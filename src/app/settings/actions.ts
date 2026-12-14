export async function resetSubscription() {
  const response = await fetch('/api/user/reset-my-subscription', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error('Failed to reset subscription');
  }

  return response.json();
} 