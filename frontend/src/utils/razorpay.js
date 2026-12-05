let sdkPromise = null;

export function loadRazorpaySdk() {
  if (typeof window !== "undefined" && window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) resolve(window.Razorpay);
      else {
        sdkPromise = null;
        reject(new Error("Razorpay SDK failed to initialize"));
      }
    };
    script.onerror = () => {
      sdkPromise = null;
      reject(new Error("Unable to load Razorpay Checkout script"));
    };
    document.head.appendChild(script);
  });

  return sdkPromise;
}
