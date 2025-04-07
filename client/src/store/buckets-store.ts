import { create } from 'zustand';
import { Bucket } from '@shared/schema';
import { queryClient } from '@/lib/queryClient';

interface BucketsState {
  buckets: Bucket[];
  activeBucketId: number | null;
  setActiveBucket: (bucketId: number) => void;
  fetchBuckets: () => Promise<void>;
}

export const useBucketsStore = create<BucketsState>((set, get) => ({
  buckets: [],
  activeBucketId: null,
  
  setActiveBucket: async (bucketId: number) => {
    try {
      await queryClient.fetchQuery({
        queryKey: [`/api/buckets/${bucketId}/activate`],
      });
      
      set({ activeBucketId: bucketId });
      get().fetchBuckets();
    } catch (error) {
      console.error('Failed to set active bucket:', error);
    }
  },
  
  fetchBuckets: async () => {
    try {
      const buckets = await queryClient.fetchQuery<Bucket[]>({
        queryKey: ['/api/buckets'],
      });
      
      const activeBucket = buckets.find(bucket => bucket.isActive);
      set({ 
        buckets, 
        activeBucketId: activeBucket?.id || null 
      });
    } catch (error) {
      console.error('Failed to fetch buckets:', error);
    }
  },
}));
