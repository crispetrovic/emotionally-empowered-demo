export function waitForSelector(selector: string, timeout = 3000): Promise<Element> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    function check() {
      const el = document.querySelector(selector);
      if (el) return resolve(el);
      if (Date.now() - start > timeout) return reject(new Error(`Selector not found: ${selector}`));
      setTimeout(check, 100);
    }
    check();
  });
} 