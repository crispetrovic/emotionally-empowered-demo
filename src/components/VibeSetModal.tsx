import { motion, AnimatePresence } from 'framer-motion';

interface VibeSetModalProps {
  isOpen: boolean;
  onClose: () => void;
  vibe: string;
}

export default function VibeSetModal({ isOpen, onClose, vibe }: VibeSetModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
            onClick={onClose}
            data-testid="modal-backdrop"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed left-[40%] top-[30%] -translate-x-1/2 -translate-y-1/2 z-50
                     bg-white rounded-xl shadow-xl p-6 max-w-sm w-full mx-4 flex items-center justify-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="text-center">
              <div className="mb-4 text-purple-500">
                <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 id="modal-title" className="text-xl font-semibold text-gray-900 mb-2">
                Vibe Set Successfully!
              </h3>
              <p className="text-gray-600 mb-4">
                Your new vibe has been set to:
              </p>
              <p className="text-lg font-medium text-purple-600 mb-6">
                "{vibe}"
              </p>
              <p className="text-sm text-gray-500 mb-6">
                This vibe will be displayed on your home page. You can change it anytime by visiting the Good Vibes page.
              </p>
              <button
                onClick={onClose}
                className="w-full px-4 py-2 bg-purple-100 text-purple-600 rounded-lg
                         hover:bg-purple-200 transition-colors duration-300"
              >
                Let's go!
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
} 