import { useState, useEffect, ReactNode, useRef } from 'react';
import { IoMicOutline, IoMicOffOutline } from 'react-icons/io5';
import React from 'react';
import { ComponentType } from 'react';

interface VoiceInputProps {
  children: ReactNode;
  onTextUpdate: (text: string) => void;
  isMultiline?: boolean;
  value?: string;
  maxLength?: number;
}

const MicOnIcon = IoMicOutline as ComponentType<{ className?: string }>;
const MicOffIcon = IoMicOffOutline as ComponentType<{ className?: string }>;

export default function VoiceInput({ 
  children, 
  onTextUpdate, 
  isMultiline = false,
  value = '',
  maxLength = Infinity 
}: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const textRef = useRef(value);

  // Keep internal reference updated with external value
  useEffect(() => {
    textRef.current = value;
  }, [value]);

  // Create recognition instance
  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognitionAPI();
      
      recognitionInstance.continuous = true;
      recognitionInstance.interimResults = false;
      
      recognitionInstance.onresult = (event: SpeechRecognitionEvent) => {
        const newText = event.results[event.results.length - 1][0].transcript;
        const currentText = textRef.current;
        
        // Append new text to existing text
        const updatedText = currentText 
          ? `${currentText} ${newText}` 
          : newText;

        // Only update if within maxLength
        if (updatedText.length <= maxLength) {
          textRef.current = updatedText.trim();
          onTextUpdate(updatedText.trim());
        }
      };

      recognitionInstance.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error('Speech recognition error:', event.error);
        // Don't stop on no-speech error
        if (event.error !== 'no-speech') {
          setIsListening(false);
        }
      };

      recognitionInstance.onend = () => {
        // Automatically restart if still listening
        if (isListening) {
          try {
            recognitionInstance.start();
          } catch (error) {
            console.error('Failed to restart recognition:', error);
            setIsListening(false);
          }
        }
      };

      setRecognition(recognitionInstance);

      return () => {
        if (recognitionInstance) {
          try {
            recognitionInstance.stop();
          } catch (error) {
            console.error('Error stopping recognition:', error);
          }
        }
      };
    }
  }, []); // Only run once on mount

  // Handle recognition state changes
  useEffect(() => {
    if (!recognition) return;

    if (isListening) {
      try {
        recognition.start();
      } catch (error) {
        console.error('Failed to start recognition:', error);
        setIsListening(false);
      }
    } else {
      recognition.stop();
    }
  }, [recognition, isListening]);

  const toggleListening = () => {
    if (!recognition) return;
    setIsListening(!isListening);
  };

  // Clone the child element and pass necessary props
  const childElement = React.Children.only(children);
  const child = React.cloneElement(childElement as React.ReactElement, {
    value: textRef.current,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const newValue = e.target.value;
      textRef.current = newValue;
      onTextUpdate(newValue);
      
      // Call the original onChange if it exists
      if ((childElement as React.ReactElement).props.onChange) {
        (childElement as React.ReactElement).props.onChange(e);
      }
    }
  });

  return (
    <div className="relative">
      {child}
      <button
        type="button"
        onClick={toggleListening}
        className={`absolute right-2 ${isMultiline ? 'top-2' : 'top-1/2 -translate-y-1/2'} p-2 rounded-full hover:bg-purple-50 transition-colors`}
        title={isListening ? 'Stop voice input' : 'Start voice input'}
      >
        {isListening ? (
          <MicOnIcon className="h-5 w-5 text-purple-600 animate-pulse" />
        ) : (
          <MicOffIcon className="h-5 w-5 text-gray-400 hover:text-purple-600" />
        )}
      </button>
    </div>
  );
} 