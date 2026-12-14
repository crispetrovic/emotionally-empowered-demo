// Load environment variables first
require('dotenv').config({ path: '.env.local' });

// Import jest-dom matchers
require('@testing-library/jest-dom');

// Mock IntersectionObserver
class MockIntersectionObserver {
  constructor(callback) {
    this.callback = callback;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.IntersectionObserver = MockIntersectionObserver;

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock URLSearchParams with required methods
class MockURLSearchParams {
  constructor(init = '') {
    this.params = new Map();
    
    if (typeof init === 'string') {
      const searchParams = new URLSearchParams(init);
      searchParams.forEach((value, key) => {
        this.params.set(key, value);
      });
    } else if (init instanceof Object) {
      Object.entries(init).forEach(([key, value]) => {
        this.params.set(key, value);
      });
    }
  }

  get(key) {
    return this.params.get(key) || null;
  }

  has(key) {
    return this.params.has(key);
  }

  forEach(callback) {
    this.params.forEach((value, key) => callback(value, key, this));
  }

  toString() {
    const pairs = [];
    this.params.forEach((value, key) => {
      pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    });
    return pairs.join('&');
  }

  *entries() {
    yield* this.params.entries();
  }

  *[Symbol.iterator]() {
    yield* this.entries();
  }
}

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn().mockResolvedValue(undefined),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
    pathname: '/',
  }),
  usePathname: jest.fn().mockReturnValue('/'),
  useSearchParams: jest.fn().mockImplementation(() => {
    const params = new MockURLSearchParams();
    // Add methods needed by the StripeReturnHandler component
    return params;
  }),
}));

// Mock Request and Headers for Next.js API route testing
global.Request = class MockRequest {
  #url;
  constructor(input, init = {}) {
    this.#url = input;
    this.method = init.method || 'GET';
    this.headers = new Headers(init.headers || {});
  }

  get url() {
    return this.#url;
  }
};

global.Headers = class MockHeaders {
  constructor(init = {}) {
    this._headers = new Map(Object.entries(init));
  }

  get(key) {
    return this._headers.get(key?.toLowerCase());
  }

  set(key, value) {
    this._headers.set(key?.toLowerCase(), value);
    return this;
  }

  has(key) {
    return this._headers.has(key?.toLowerCase());
  }

  append(key, value) {
    const existingValue = this.get(key);
    if (existingValue) {
      this.set(key, `${existingValue}, ${value}`);
    } else {
      this.set(key, value);
    }
  }

  delete(key) {
    this._headers.delete(key?.toLowerCase());
  }

  forEach(callback) {
    this._headers.forEach((value, key) => callback(value, key, this));
  }

  *entries() {
    yield* this._headers.entries();
  }

  *[Symbol.iterator]() {
    yield* this.entries();
  }
};

// Mock Response object for fetch
class Response {
  constructor(body = '', init = {}) {
    this.body = body;
    this.ok = init.ok ?? true;
    this.status = init.status ?? 200;
    this.statusText = init.statusText ?? 'OK';
    this.headers = new Headers(init.headers);
  }

  clone() {
    return new Response(this.body, {
      ok: this.ok,
      status: this.status,
      statusText: this.statusText,
      headers: new Headers(this.headers)
    });
  }

  async json() {
    if (typeof this.body === 'string') {
      return JSON.parse(this.body);
    }
    return this.body;
  }

  async text() {
    if (typeof this.body === 'object') {
      return JSON.stringify(this.body);
    }
    return this.body;
  }
}

global.Response = Response;

// Mock fetch responses
global.fetch = jest.fn((url, options) => {
  return Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({}),
    clone: function() {
      return this;
    }
  });
});

 