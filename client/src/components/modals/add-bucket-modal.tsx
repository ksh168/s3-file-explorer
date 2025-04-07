import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { insertBucketSchema, InsertBucket } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

interface AddBucketModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddBucketModal({ isOpen, onOpenChange }: AddBucketModalProps) {
  const { toast } = useToast();

  // Form validation schema
  const formSchema = insertBucketSchema.extend({
    endpoint: z.string().optional().nullable(),
    region: z.string().transform(val => val || "us-east-1"),
  });

  // Form hook
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      provider: "aws",
      region: "us-east-1",
      endpoint: "",
      accessKey: "",
      secretKey: "",
    },
  });

  const addBucketMutation = useMutation({
    mutationFn: async (data: InsertBucket) => {
      return apiRequest("POST", "/api/buckets", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Successfully connected to bucket",
        variant: "default",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/buckets"] });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to connect: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    // Convert empty string to undefined for endpoint
    const formattedData = {
      ...data,
      endpoint: data.endpoint || undefined,
    };
    addBucketMutation.mutate(formattedData as InsertBucket);
  };
  
  const isAwsProvider = form.watch("provider") === "aws";

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect to S3 Bucket</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bucket Name</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="my-bucket-name" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="provider"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Provider</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select provider" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="aws">Amazon S3</SelectItem>
                      <SelectItem value="wasabi">Wasabi</SelectItem>
                      <SelectItem value="digitalocean">DigitalOcean Spaces</SelectItem>
                      <SelectItem value="backblaze">Backblaze B2</SelectItem>
                      <SelectItem value="minio">MinIO</SelectItem>
                      <SelectItem value="other">Other S3-Compatible</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="region"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Region</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder={form.watch("provider") === "wasabi" ? "us-east-1" : "us-east-1"} 
                      {...field} 
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    {form.watch("provider") === "wasabi" && "For Wasabi, use the region from your bucket (e.g., us-east-1, eu-central-1)"}
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="endpoint"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Endpoint {isAwsProvider && "(Optional)"}</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder={
                        form.watch("provider") === "wasabi" 
                          ? "https://s3.wasabisys.com" 
                          : "https://s3.amazonaws.com"
                      } 
                      {...field} 
                      value={field.value || ""}
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    {isAwsProvider 
                      ? "Leave empty for AWS S3." 
                      : form.watch("provider") === "wasabi"
                        ? "For Wasabi: https://s3.wasabisys.com or https://s3.{region}.wasabisys.com"
                        : "Required for this provider."}
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="accessKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Access Key</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="AKIAIOSFODNN7EXAMPLE" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="secretKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Secret Key</FormLabel>
                  <FormControl>
                    <Input 
                      type="password"
                      placeholder="Enter secret key" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={addBucketMutation.isPending}
              >
                {addBucketMutation.isPending ? "Connecting..." : "Connect"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
