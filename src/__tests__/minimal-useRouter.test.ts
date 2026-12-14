import { useRouter } from 'next/navigation';

describe('Minimal useRouter mock test', () => {
  it('should return a mock router object with expected properties', () => {
    const router = useRouter();
    expect(router).toBeDefined();
    expect(typeof router.push).toBe('function');
    expect(typeof router.replace).toBe('function');
    expect(typeof router.prefetch).toBe('function');
    expect(typeof router.back).toBe('function');
    expect(typeof router.forward).toBe('function');
    expect(typeof router.refresh).toBe('function');
    expect(typeof router).toBe('object');
  });
}); 