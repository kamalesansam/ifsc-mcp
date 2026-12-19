// Real codes from the dataset that "Try another code" walks through. The build fails if one is
// missing from the release it reads.
export const SAMPLES = ["SBIN0000001", "HDFC0CAACOB", "UTIB0000001", "TNGB0000001"] as const;
export const FEATURED = SAMPLES[0];

// The search the page opens with. The build fails if it stops matching more than one page.
export const FEATURED_SEARCH = { bank: "HDFC", state: "MAHARASHTRA", place: "PUNE" } as const;
