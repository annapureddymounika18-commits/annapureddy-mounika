
export async function fetchWithRetry(url: string, options: RequestInit = {}, maxRetries = 3, delay = 5000): Promise<Response> {
  let lastError: any;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options);
      
      // If result is 503 (Service Unavailable), retry
      if (response.status === 503 && i < maxRetries - 1) {
        console.warn(`Attempt ${i + 1} failed with 503. Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      return response;
    } catch (error) {
      lastError = error;
      if (i < maxRetries - 1) {
        console.warn(`Attempt ${i + 1} failed. Retrying in ${delay}ms...`, error);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError || new Error("Maximum retries reached");
}
