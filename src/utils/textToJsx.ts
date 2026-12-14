import React, { ReactNode } from 'react';

/**
 * Converts text with line breaks into React JSX elements
 * 
 * - Two consecutive line breaks create a new paragraph
 * - Lines starting with '## ' become h2 headers
 * - Lines starting with '### ' become h3 headers
 * - Lines starting with '#### ' become h4 headers
 * - Lines starting with '- ' become list items
 * 
 * @param text The text to convert
 * @returns An array of React JSX elements
 */
export function textToJsx(text: string): React.ReactNode[] {
  if (!text) return [];
  
  // Split text by double newline (paragraph breaks)
  const paragraphs = text.split(/\n\n+/);
  const elements: React.ReactNode[] = [];
  
  paragraphs.forEach((paragraph, index) => {
    // Trim whitespace
    const trimmed = paragraph.trim();
    
    // Skip empty paragraphs
    if (!trimmed) return;
    
    // Check for headers - headers should stay as a single unit
    if (trimmed.startsWith('## ')) {
      elements.push(React.createElement('h2', { 
        key: `h2-${index}`, 
        className: "text-xl font-semibold mt-6 mb-3" 
      }, trimmed.substring(3)));
      return;
    }
    
    if (trimmed.startsWith('### ')) {
      elements.push(React.createElement('h3', { 
        key: `h3-${index}`, 
        className: "text-lg font-semibold mt-5 mb-2" 
      }, trimmed.substring(4)));
      return;
    }
    
    if (trimmed.startsWith('#### ')) {
      elements.push(React.createElement('h4', { 
        key: `h4-${index}`, 
        className: "text-md font-semibold mt-4 mb-2" 
      }, trimmed.substring(5)));
      return;
    }
    
    // Check for lists - lists should stay as a single unit
    if (trimmed.includes('\n- ')) {
      const listTitle = trimmed.split('\n- ')[0];
      const listItems = trimmed.split('\n- ').slice(1);
      
      elements.push(React.createElement('div', { key: `list-container-${index}` }, [
        listTitle && React.createElement('p', { key: 'list-title', className: "mb-2" }, listTitle),
        React.createElement('ul', { 
          key: 'list-items', 
          className: "list-disc pl-5 mb-4 space-y-1" 
        }, listItems.map((item, itemIndex) => 
          React.createElement('li', { key: itemIndex }, item)
        ))
      ]));
      return;
    }
    
    // For regular paragraphs, split into sentences for more granular reveal
    // Use a regex that handles common sentence endings (.!?)
    const sentences = trimmed.split(/(?<=[.!?])\s+/);
    
    // If it's just one sentence, treat it normally
    if (sentences.length === 1) {
      elements.push(
        React.createElement('p', { 
          key: `p-${index}`, 
          className: "mb-4" 
        }, trimmed)
      );
      return;
    }
    
    // Group sentences into chunks of 1-2 sentences each
    sentences.forEach((sentence, sentenceIndex) => {
      if (sentence.trim()) {
        elements.push(
          React.createElement('p', { 
            key: `p-${index}-${sentenceIndex}`, 
            className: sentenceIndex < sentences.length - 1 ? "mb-2" : "mb-4" 
          }, sentence.trim())
        );
      }
    });
  });
  
  return elements;
}

/**
 * Converts challenge text with line breaks into React JSX elements
 * Similar to textToJsx but with some styling differences for the challenge section
 * 
 * @param text The challenge text to convert
 * @returns An array of React JSX elements
 */
export function challengeToJsx(text: string): React.ReactNode[] {
  if (!text) return [];
  
  // Split text by double newline (paragraph breaks)
  const paragraphs = text.split(/\n\n+/);
  const elements: React.ReactNode[] = [];
  
  paragraphs.forEach((paragraph, index) => {
    // Trim whitespace
    const trimmed = paragraph.trim();
    
    // Skip empty paragraphs
    if (!trimmed) return;
    
    // Handle challenge title (usually the first paragraph) - keep as a single unit
    if (index === 0 && (trimmed.includes("Today's Challenge") || trimmed.includes("Challenge"))) {
      elements.push(React.createElement('p', { 
        key: `challenge-title-${index}`, 
        className: "font-medium mb-3" 
      }, trimmed));
      return;
    }
    
    // Check for lists - lists should stay as a single unit
    if (trimmed.includes('\n- ')) {
      const listTitle = trimmed.split('\n- ')[0];
      const listItems = trimmed.split('\n- ').slice(1);
      
      elements.push(React.createElement('div', { key: `challenge-list-${index}` }, [
        listTitle && React.createElement('p', { key: 'challenge-list-title', className: "mb-2" }, listTitle),
        React.createElement('ul', { 
          key: 'challenge-list-items', 
          className: "list-disc pl-5 mb-3 space-y-1" 
        }, listItems.map((item, itemIndex) => 
          React.createElement('li', { key: itemIndex }, item)
        ))
      ]));
      return;
    }
    
    // For regular paragraphs, split into sentences for more granular reveal
    const sentences = trimmed.split(/(?<=[.!?])\s+/);
    
    // If it's just one sentence, treat it normally
    if (sentences.length === 1) {
      elements.push(
        React.createElement('p', { 
          key: `challenge-p-${index}`, 
          className: "mb-3" 
        }, trimmed)
      );
      return;
    }
    
    // Group sentences into individual paragraph elements for progressive reveal
    sentences.forEach((sentence, sentenceIndex) => {
      if (sentence.trim()) {
        elements.push(
          React.createElement('p', { 
            key: `challenge-p-${index}-${sentenceIndex}`, 
            className: sentenceIndex < sentences.length - 1 ? "mb-2" : "mb-3" 
          }, sentence.trim())
        );
      }
    });
  });
  
  return elements;
} 