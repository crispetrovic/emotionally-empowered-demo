'use client';

import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Link from 'next/link';

export default function FAQsPage() {
  // Mock FAQs data
  const faqs = [
    {
      question: "What is the Emotionally-Empowered App?",
      answer: "The Emotionally-Empowered App is designed to help you track, understand, and improve your emotional well-being through regular journaling, emotional awareness exercises, and progress tracking."
    },
    {
      question: "How do I make an entry?",
      answer: "Click on the 'Make Entry' button in the navigation bar, then fill out the form with your location, a description of what happened, what you'd like to do, and how you're feeling."
    },
    {
      question: "What are the different status levels?",
      answer: "As you make more entries, you'll progress through different status levels: Newbie (starting), Habit-building (50+ entries), Consistency (100+ entries), Commitment (150+ entries), Rockstar (200+ entries), Champion (250+ entries), and Master (300+ entries)."
    },
    {
      question: "How do I favorite an entry?",
      answer: "In the History tab, you can click the heart icon on any entry to mark it as a favorite for easy access later."
    },
    {
      question: "What is the Chart feature?",
      answer: "The Chart feature provides a visual representation of your emotional patterns over time, showing the distribution of different emotions in your entries."
    }
  ];
  
  return (
    <Layout title="FAQs" showBack={true} showNavigation={false}>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-purple-700">
          Frequently Asked Questions
        </h2>
        <p className="text-gray-600">
          Find answers to common questions about the Emotionally-Empowered App.
        </p>
      </div>
      
      {faqs.map((faq, index) => (
        <Card key={index} className="mb-4">
          <h3 className="font-semibold text-gray-800 mb-2">{faq.question}</h3>
          <p className="text-gray-600">{faq.answer}</p>
        </Card>
      ))}
      
      <Card className="bg-purple-50 border border-purple-100">
        <h3 className="font-semibold text-purple-800 mb-2">Still have questions?</h3>
        <p className="text-purple-700 mb-4">
          If you couldn't find the answer you were looking for, please reach out to our support team.
        </p>
        <Link href="mailto:support@emotionally-empowered.app" className="text-purple-600 font-medium">
          support@emotionally-empowered.app
        </Link>
      </Card>
      
      <div className="mt-6">
        <Link href="/home" className="text-purple-600 font-medium">
          ← Back to Home
        </Link>
      </div>
    </Layout>
  );
}
