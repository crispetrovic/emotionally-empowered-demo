'use client';

export default function CustomStyles() {
  return (
    <style jsx global>{`
      /* Ensure emotion tags always display their background color */
      .emotion-tag {
        background-color: var(--emotion-color, #6B7280) !important;
        color: white !important;
      }
    `}</style>
  );
} 