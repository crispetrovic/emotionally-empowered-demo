'use client';

import { IconType } from 'react-icons';
import Link from 'next/link';
import { 
  FaQuestionCircle, 
  FaBook, 
  FaSun, 
  FaExternalLinkAlt,
  FaUsers,
  FaFileContract,
  FaHeart,
  FaStar
} from 'react-icons/fa';
import { ComponentType } from 'react';

interface Resource {
  title: string;
  icon: IconType;
  path: string;
  description: string;
  isExternal?: boolean;
}

const resources: Resource[] = [
  {
    title: 'FAQs',
    icon: FaQuestionCircle,
    path: 'https://www.notion.so/emotionally-empowered/Getting-the-most-out-of-the-Emotionally-Empowered-App-da9aa39707d54b2ab604d2da1e60c4d5',
    description: 'Find answers to commonly asked questions',
    isExternal: true
  },
  {
    title: 'Lessons',
    icon: FaBook,
    path: '/lessons',
    description: 'Learn about emotional intelligence and well-being'
  },
  {
    title: 'Good Vibes',
    icon: FaSun,
    path: '/resources/good-vibes',
    description: 'Daily inspiration and positive content'
  },
  {
    title: 'Emotionally Empowered Blog',
    icon: FaExternalLinkAlt,
    path: '/blog',
    description: 'Read our latest articles and insights'
  },
  {
    title: 'Community',
    icon: FaUsers,
    path: '/community',
    description: 'Connect with others on their emotional journey'
  },
  {
    title: 'Terms & Conditions',
    icon: FaFileContract,
    path: 'https://emotionally-empowered.notion.site/Terms-Conditions-83d15a05da624bbd915711d7c63289d9',
    description: 'Review our terms of service',
    isExternal: true
  },
  {
    title: 'Reach out',
    icon: FaHeart,
    path: 'https://www.notion.so/emotionally-empowered/Reach-out-20214816b1e280bea158da9e8b2604fe',
    description: 'Share feedback. Get support.',
    isExternal: true
  },
  {
    title: 'Changelog',
    icon: FaStar,
    path: 'https://www.notion.so/emotionally-empowered/Change-log-20214816b1e280ae8ce5f1fbf138d981',
    description: 'See the latest updates',
    isExternal: true
  }
];

export default function ResourcesPage() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {resources.map((resource) => {
        const Icon = resource.icon as ComponentType<{ className?: string }>;
        const isComingSoon = resource.title === 'Community' || resource.title === 'Emotionally Empowered Blog';
        
        if (isComingSoon) {
          return (
            <div 
              key={resource.path}
              className="relative flex items-start space-x-4 p-6 bg-white dark:bg-dark-card rounded-lg shadow-sm dark:shadow-md border border-gray-100 dark:border-gray-800 border-t-[3px] border-t-purple-600 dark:border-t-purple-500 theme-transition"
            >
              <div className="absolute inset-x-0 top-0 rounded-t-lg py-1">
                <span className="block text-center text-xs font-normal text-purple-600 dark:text-purple-400 theme-transition">
                  Coming Soon
                </span>
              </div>
              <div className="flex-shrink-0">
                <Icon className="w-6 h-6 text-purple-600 dark:text-purple-400 theme-transition" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white whitespace-nowrap theme-transition">
                  {resource.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm mt-1 theme-transition">
                  {resource.description}
                </p>
              </div>
            </div>
          );
        }

        if (resource.isExternal) {
          const ExternalIcon = FaExternalLinkAlt as ComponentType<{ className?: string }>;
          return (
            <a 
              key={resource.path}
              href={resource.path}
              target="_blank"
              rel="noopener noreferrer"
              className="relative flex items-start space-x-4 p-6 bg-white dark:bg-dark-card rounded-lg shadow-sm dark:shadow-md border border-gray-100 dark:border-gray-800 hover:border-purple-100 dark:hover:border-purple-800 hover:shadow-md transition-all cursor-pointer theme-transition"
            >
              <div className="flex-shrink-0">
                <Icon className="w-6 h-6 text-purple-600 dark:text-purple-400 theme-transition" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white whitespace-nowrap flex items-center theme-transition">
                  {resource.title}
                  <ExternalIcon className="w-3 h-3 ml-2 text-gray-400 dark:text-gray-500 theme-transition" />
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm mt-1 theme-transition">
                  {resource.description}
                </p>
              </div>
            </a>
          );
        }

        return (
          <Link 
            key={resource.path}
            href={resource.path}
            className="relative flex items-start space-x-4 p-6 bg-white dark:bg-dark-card rounded-lg shadow-sm dark:shadow-md border border-gray-100 dark:border-gray-800 hover:border-purple-100 dark:hover:border-purple-800 hover:shadow-md transition-all cursor-pointer theme-transition"
          >
            <div className="flex-shrink-0">
              <Icon className="w-6 h-6 text-purple-600 dark:text-purple-400 theme-transition" />
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white whitespace-nowrap theme-transition">
                {resource.title}
              </h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm mt-1 theme-transition">
                {resource.description}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
} 