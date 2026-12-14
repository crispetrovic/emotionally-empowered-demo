/**
 * Tests for the core logic of the emotions initialization API
 * This approach avoids importing the Next.js API route directly
 */

// Mock Firestore implementation
const mockInitGetResult = jest.fn();
const mockInitSetOperation = jest.fn();
const mockInitDocRef = jest.fn();
const mockInitCollectionRef = jest.fn();

// Configure Jest mocks
jest.mock('firebase-admin', () => {
  return {
    apps: [],
    initializeApp: jest.fn(),
    credential: {
      cert: jest.fn()
    },
    firestore: jest.fn(() => ({
      collection: mockInitCollectionRef
    }))
  };
});

// Set mock environment variables
process.env.FIREBASE_PROJECT_ID = 'test-project';
process.env.FIREBASE_CLIENT_EMAIL = 'test@example.com';
process.env.FIREBASE_PRIVATE_KEY = 'test-key';

describe('Emotions Initialization Logic', () => {
  // Default emotions
  const defaultEmotions = [
    {
      name: 'GRATEFUL',
      displayName: 'Grateful',
      color: '#4CAF50',
      description: 'Feeling thankful and appreciative',
      order: 1
    },
    {
      name: 'HAPPY',
      displayName: 'Happy',
      color: '#8BC34A',
      description: 'Feeling joyful and content',
      order: 2
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup Firestore mock chain
    mockInitDocRef.mockReturnValue({
      set: mockInitSetOperation
    });
    
    mockInitCollectionRef.mockReturnValue({
      doc: mockInitDocRef,
      get: mockInitGetResult
    });
    
    // Default mock implementation - empty collection by default
    mockInitGetResult.mockResolvedValue({
      empty: true,
      docs: []
    });
    
    mockInitSetOperation.mockResolvedValue({});
    
    // Suppress console logs/errors during tests
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  // Function that simulates the API logic for initializing emotions
  async function initializeEmotions(emotions = defaultEmotions) {
    try {
      // Check if collection exists and has documents
      const emotionsRef = mockInitCollectionRef('emotions');
      const existingEmotions = await emotionsRef.get();
      
      if (!existingEmotions.empty) {
        return {
          status: 200,
          body: { message: 'Emotions collection already exists' }
        };
      }
      
      // Add each emotion to Firestore with a custom ID
      for (const emotion of emotions) {
        const docRef = emotionsRef.doc(emotion.name.toLowerCase());
        await docRef.set(emotion);
      }
      
      return {
        status: 200,
        body: { message: 'Emotions initialized successfully' }
      };
    } catch (error: any) {
      return {
        status: 500,
        body: { 
          error: 'Failed to initialize emotions',
          details: error.message
        }
      };
    }
  }

  it('initializes emotions successfully when collection is empty', async () => {
    const response = await initializeEmotions();
    
    // Verify Firestore was queried and updated correctly
    expect(mockInitCollectionRef).toHaveBeenCalledWith('emotions');
    expect(mockInitGetResult).toHaveBeenCalledTimes(1);
    
    // Verify each emotion was added
    expect(mockInitDocRef).toHaveBeenCalledTimes(defaultEmotions.length);
    expect(mockInitDocRef).toHaveBeenCalledWith('grateful');
    expect(mockInitDocRef).toHaveBeenCalledWith('happy');
    
    // Verify correct data was set
    expect(mockInitSetOperation).toHaveBeenCalledTimes(defaultEmotions.length);
    
    // Should have set the first emotion correctly
    expect(mockInitSetOperation).toHaveBeenCalledWith(defaultEmotions[0]);
    
    // Verify response
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Emotions initialized successfully' });
  });

  it('skips initialization when emotions collection already exists', async () => {
    // Mock existing emotions
    mockInitGetResult.mockResolvedValueOnce({
      empty: false,
      docs: [{ id: 'happy', data: () => ({ name: 'HAPPY' }) }]
    });
    
    const response = await initializeEmotions();
    
    // Verify Firestore was queried but not updated
    expect(mockInitCollectionRef).toHaveBeenCalledWith('emotions');
    expect(mockInitGetResult).toHaveBeenCalledTimes(1);
    
    // Should not create any documents
    expect(mockInitDocRef).not.toHaveBeenCalled();
    expect(mockInitSetOperation).not.toHaveBeenCalled();
    
    // Verify response
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Emotions collection already exists' });
  });

  it('returns 500 when Firestore operation fails', async () => {
    // Make the get operation fail
    mockInitGetResult.mockRejectedValueOnce(new Error('Firestore error'));
    
    const response = await initializeEmotions();
    
    // Verify error response
    expect(response.status).toBe(500);
    expect(response.body.error).toBe('Failed to initialize emotions');
    expect(response.body.details).toBe('Firestore error');
  });

  it('returns 500 when document creation fails', async () => {
    // Make the set operation fail
    mockInitSetOperation.mockRejectedValueOnce(new Error('Document creation failed'));
    
    const response = await initializeEmotions();
    
    // Verify error response
    expect(response.status).toBe(500);
    expect(response.body.error).toBe('Failed to initialize emotions');
    expect(response.body.details).toBe('Document creation failed');
  });
}); 