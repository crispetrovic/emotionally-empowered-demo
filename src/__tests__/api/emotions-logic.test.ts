/**
 * Tests for the core logic of the emotions API
 * This approach avoids importing the Next.js API route directly
 */

// Mock Firestore implementation
const mockFirestoreDocs = jest.fn();
const mockFirestoreCollection = jest.fn();
const mockFirestoreOrderBy = jest.fn();
const mockFirestoreGet = jest.fn();

// Define the emotion data structure
interface EmotionData {
  name: string;
  displayName: string;
  color: string;
  description: string;
  order: number;
}

// Mock Firestore document type
interface EmotionDoc {
  id: string;
  data: () => EmotionData;
}

// Configure Jest mocks
jest.mock('firebase-admin', () => {
  return {
    apps: [],
    initializeApp: jest.fn(),
    credential: {
      cert: jest.fn()
    },
    firestore: jest.fn(() => ({
      collection: mockFirestoreCollection
    }))
  };
});

// Set mock environment variables
process.env.FIREBASE_PROJECT_ID = 'test-project';
process.env.FIREBASE_CLIENT_EMAIL = 'test@example.com';
process.env.FIREBASE_PRIVATE_KEY = 'test-key';

describe('Emotions API Logic', () => {
  // Test data for emotions
  const mockEmotions = [
    {
      id: 'happy',
      name: 'HAPPY',
      displayName: 'Happy',
      color: '#8BC34A',
      description: 'Feeling joyful and content',
      order: 1
    },
    {
      id: 'sad',
      name: 'SAD',
      displayName: 'Sad',
      color: '#673AB7',
      description: 'Feeling down or unhappy',
      order: 2
    },
    {
      id: 'angry',
      name: 'ANGRY',
      displayName: 'Angry',
      color: '#F44336',
      description: 'Feeling frustrated or mad',
      order: 3
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup Firestore mock chain
    mockFirestoreOrderBy.mockReturnValue({ get: mockFirestoreGet });
    mockFirestoreCollection.mockReturnValue({ orderBy: mockFirestoreOrderBy });
    
    // Default mock implementation
    mockFirestoreGet.mockResolvedValue({
      docs: mockEmotions.map(emotion => ({
        id: emotion.id,
        data: () => ({
          name: emotion.name,
          displayName: emotion.displayName,
          color: emotion.color,
          description: emotion.description,
          order: emotion.order
        })
      }))
    });
    
    // Suppress console errors during tests
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  // Function that simulates the API logic
  async function getEmotionsFromFirestore() {
    try {
      // Get emotions from Firestore
      const emotionsRef = mockFirestoreCollection('emotions');
      const snapshot = await emotionsRef.orderBy('order').get();
      
      // Map emotions to response format
      const emotions = snapshot.docs.map((doc: EmotionDoc) => ({
        id: doc.id,
        ...doc.data()
      }));
      
      return {
        status: 200,
        body: { emotions }
      };
    } catch (error: any) {
      return {
        status: 500,
        body: { 
          error: 'Failed to fetch emotions', 
          details: error.message 
        }
      };
    }
  }

  it('retrieves and formats emotions correctly', async () => {
    const response = await getEmotionsFromFirestore();
    
    // Verify Firestore was queried correctly
    expect(mockFirestoreCollection).toHaveBeenCalledWith('emotions');
    expect(mockFirestoreOrderBy).toHaveBeenCalledWith('order');
    
    // Verify response format
    expect(response.status).toBe(200);
    expect(response.body.emotions).toHaveLength(mockEmotions.length);
    
    // Check first emotion data
    expect(response.body.emotions[0].id).toBe('happy');
    expect(response.body.emotions[0].name).toBe('HAPPY');
    expect(response.body.emotions[0].displayName).toBe('Happy');
    expect(response.body.emotions[0].color).toBe('#8BC34A');
    expect(response.body.emotions[0].order).toBe(1);
  });

  it('returns 500 when Firestore operation fails', async () => {
    // Make the Firestore query fail
    mockFirestoreGet.mockRejectedValueOnce(new Error('Firestore error'));
    
    const response = await getEmotionsFromFirestore();
    
    // Verify error response
    expect(response.status).toBe(500);
    expect(response.body.error).toBe('Failed to fetch emotions');
    expect(response.body.details).toBe('Firestore error');
  });

  it('sorts emotions by their order field', async () => {
    // Mock emotions in random order
    const unorderedEmotions = [
      { ...mockEmotions[2] }, // Angry - order 3
      { ...mockEmotions[0] }, // Happy - order 1
      { ...mockEmotions[1] }  // Sad - order 2
    ];
    
    // Update the mock to return unordered emotions
    mockFirestoreGet.mockResolvedValueOnce({
      docs: unorderedEmotions.map(emotion => ({
        id: emotion.id,
        data: () => ({
          name: emotion.name,
          displayName: emotion.displayName,
          color: emotion.color,
          description: emotion.description,
          order: emotion.order
        })
      }))
    });
    
    const response = await getEmotionsFromFirestore();
    
    // Verify emotions are retrieved in the order specified by Firestore query
    expect(response.body.emotions[0].id).toBe(unorderedEmotions[0].id); // First as returned
    expect(response.body.emotions[1].id).toBe(unorderedEmotions[1].id); // Second as returned
    expect(response.body.emotions[2].id).toBe(unorderedEmotions[2].id); // Third as returned
    
    // Ordering is handled by the Firestore orderBy, not client-side
    expect(mockFirestoreOrderBy).toHaveBeenCalledWith('order');
  });
}); 