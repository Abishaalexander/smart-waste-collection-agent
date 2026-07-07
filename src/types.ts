export interface Bin {
  id: string;
  area: string;
  level: number;
  status: 'Normal' | 'Nearly Full' | 'Overflow Risk';
  lastCollected: string;
}

export interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
}

export interface AIRecommendation {
  binId: string;
  area: string;
  level: number;
  recommendation: string;
  priority: 'High' | 'Medium' | 'Low';
}
