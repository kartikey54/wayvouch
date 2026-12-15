export type AffiliateStatus = "active" | "pending";

export interface Offer {
  id: string;
  name: string;
  summary: string;
  /** Lowercase keywords describing what the tool is for. Used for fit ranking. */
  tags: string[];
  /** Capabilities used for hard constraints. */
  traits: {
    free_tier?: boolean;
    open_source?: boolean;
    self_hostable?: boolean;
  };
  /** Where the redirect worker sends the visitor. */
  affiliate_url: string;
  /** "pending" until we have been accepted into the vendor program. */
  affiliate_status: AffiliateStatus;
  /** Internal bookkeeping only. Never read by the ranking code. */
  commission_note?: string;
}

export interface Constraints {
  free_tier?: boolean;
  open_source?: boolean;
  self_hostable?: boolean;
  limit?: number;
}

export interface Match {
  offer: Offer;
  score: number;
  reasons: string[];
}
