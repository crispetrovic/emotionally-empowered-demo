'use client';

import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Link from 'next/link';

export default function BlogPage() {
  // Mock blog posts
  const blogPosts = [
    {
      id: 1,
      title: "Understanding Your Emotional Patterns",
      excerpt: "Learn how to identify recurring emotional patterns and use them for personal growth.",
      date: "Mar 20, 2025",
      readTime: "5 min read"
    },
    {
      id: 2,
      title: "The Science Behind Journaling",
      excerpt: "Research shows that regular journaling can reduce stress and improve mental clarity.",
      date: "Mar 15, 2025",
      readTime: "7 min read"
    },
    {
      id: 3,
      title: "5 Ways to Practice Emotional Intelligence",
      excerpt: "Simple exercises to develop your emotional intelligence in everyday situations.",
      date: "Mar 10, 2025",
      readTime: "6 min read"
    },
    {
      id: 4,
      title: "Building Resilience Through Self-Awareness",
      excerpt: "How understanding your emotions can help you bounce back from challenges.",
      date: "Mar 5, 2025",
      readTime: "8 min read"
    }
  ];
  
  return (
    <Layout title="Blog" showBack={true} showNavigation={false}>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-purple-700">
          Emotionally Empowered Blog
        </h2>
        <p className="text-gray-600">
          Insights and tips for your emotional well-being journey.
        </p>
      </div>
      
      {blogPosts.map((post) => (
        <Card key={post.id} className="mb-4">
          <h3 className="font-semibold text-gray-800 mb-2">{post.title}</h3>
          <p className="text-gray-600 mb-3">{post.excerpt}</p>
          <div className="flex justify-between text-sm text-gray-500">
            <span>{post.date}</span>
            <span>{post.readTime}</span>
          </div>
        </Card>
      ))}
      
      <Card className="bg-purple-50 border border-purple-100">
        <h3 className="font-semibold text-purple-800 mb-2">Subscribe to Our Newsletter</h3>
        <p className="text-purple-700 mb-4">
          Get the latest articles and tips delivered straight to your inbox.
        </p>
        <div className="flex">
          <input 
            type="email" 
            placeholder="Your email address" 
            className="flex-1 px-3 py-2 border border-gray-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
          <button className="bg-purple-600 text-white px-4 py-2 rounded-r-lg hover:bg-purple-700">
            Subscribe
          </button>
        </div>
      </Card>
      
      <div className="mt-6">
        <Link href="/home" className="text-purple-600 font-medium">
          ← Back to Home
        </Link>
      </div>
    </Layout>
  );
}
