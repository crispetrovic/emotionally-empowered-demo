# Subscription Testing

This directory contains tests for the subscription system in the Emotionally Empowered application. The tests cover subscription management, verification, and subscription-based permissions.

## Test Files

### 1. `subscription.test.tsx`
Tests the subscription management UI in the Settings page, including:
- Displaying subscription status (Free vs Empowered)
- Showing correct entry limits for free users
- Initiating subscription upgrades
- Admin tools for subscription management

### 2. `subscription-permissions.test.tsx`
Tests subscription-based permissions, including:
- Entry limit enforcement for free users
- Premium features access for paid subscribers
- Handling errors and edge cases

### 3. `subscription-success.test.tsx`
Tests the subscription success page, including:
- Verifying a successful subscription
- Handling verification errors
- Navigation after subscription

## Running Tests

To run the tests:

```bash
# Run all tests
npm test

# Run subscription tests specifically
npm test -- subscription

# Run a specific test file
npm test -- subscription-success
```

## Test Environment Setup

The tests use:
- Vitest for test running and assertions
- React Testing Library for component rendering and interaction
- Mocked API responses for Stripe and Firebase interactions

## Mocked Features

The tests mock several external dependencies:
- Firebase Authentication
- Stripe API responses
- Next.js router and navigation
- UI components for simplified testing

## Common Test Cases

1. **Free user subscription state**: Tests that users on the free plan see correct limitations
2. **Premium user subscription state**: Tests that premium users have access to all features
3. **Subscription upgrade flow**: Tests the process of upgrading from free to premium
4. **API error handling**: Tests how the UI responds to API errors
5. **Admin functionality**: Tests admin-specific features for managing subscriptions 