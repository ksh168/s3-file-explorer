import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bucket } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

interface EditBucketModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  bucket: Bucket | null;
}

export function EditBucketModal({ isOpen, onOpenChange, bucket }: EditBucketModalProps) {
  const { toast } = useToast();

  // Form validation schema
  const formSchema = z.object({
    name: z.string().min(1, "Bucket name is required"),
    provider: z.enum(["aws", "wasabi", "digitalocean", "backblaze", "minio", "other"]),
    region: z.string().transform(val => val || "us-east-1"),
    endpoint: z.string().optional().nullable(),
    accessKey: z.string().min(1, "Access key is required"),
    secretKey: z.string().min(1, "Secret key is required"),
  });

  // Form hook
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    values: bucket ? {
      name: bucket.name,
      provider: bucket.provider as any,
      region: bucket.region,
      endpoint: bucket.endpoint || "",
      accessKey: bucket.accessKey,
      secretKey: bucket.secretKey,
    } : {
      name: "",
      provider: "aws",
      region: "us-east-1",
      endpoint: "",
      accessKey: "",
      secretKey: "",
    },
  });

  // Reset form when bucket changes
  useEffect(() => {
    if (bucket) {
      form.reset({
        name: bucket.name,
        provider: bucket.provider as any,
        region: bucket.region,
        endpoint: bucket.endpoint || "",
        accessKey: bucket.accessKey,
        secretKey: bucket.secretKey,
      });
    }
  }, [bucket, form]);

  const updateBucketMutation = useMutation({
    mutationFn: async (data: z.infer<typeof formSchema>) => {
      if (!bucket) return null;
      console.log("Updating bucket with id:", bucket.id, "and data:", data);
      try {
        const response = await apiRequest("PUT", `/api/buckets/${bucket.id}`, data);
        const responseData = await response.json();
        console.log("Update response data:", responseData);
        return responseData;
      } catch (error) {
        console.error("Error in update mutation:", error);
        // Extract validation errors if available
        if (error instanceof Error) {
          const match = error.message.match(/400: (.+)/);
          if (match) {
            try {
              const errorData = JSON.parse(match[1]);
              if (errorData.details) {
                // Set field errors in the form
                errorData.details.forEach((detail: any) => {
                  if (detail.path && detail.path.length > 0) {
                    const fieldName = detail.path[0] as keyof z.infer<typeof formSchema>;
                    form.setError(fieldName, {
                      type: "server",
                      message: detail.message
                    });
                  }
                });
              }
            } catch (e) {
              console.error("Failed to parse validation errors:", e);
            }
          }
        }
        throw error;
      }
    },
    onSuccess: (data) => {
      console.log("Update successful:", data);
      toast({
        title: "Success",
        description: "Bucket configuration updated successfully",
        variant: "default",
      });
      // Invalidate all queries that could have bucket data
      queryClient.invalidateQueries({ queryKey: ["/api/buckets"] });
      queryClient.invalidateQueries({ queryKey: [`/api/buckets/${bucket?.id}`] });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      console.error("Update mutation error:", error);
      // Don't set a general toast error here if we've already set field-specific errors
      if (!form.formState.errors || Object.keys(form.formState.errors).length === 0) {
        toast({
          title: "Error",
          description: `Failed to update bucket: ${error.message}`,
          variant: "destructive",
        });
      }
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    console.log("Form submitted with values:", data);
    // Clear any previous errors
    form.clearErrors();
    
    // Convert empty string to undefined for endpoint
    const formattedData = {
      ...data,
      endpoint: data.endpoint || undefined,
    };
    console.log("Submitting formatted data:", formattedData);
    updateBucketMutation.mutate(formattedData);
  };
  
  const isAwsProvider = form.watch("provider") === "aws";

  // Add a note explaining that the bucket might need reconnection
  const renderConnectionNote = () => {
    const hasChangedCredentials = 
      bucket && 
      (form.watch("accessKey") !== bucket.accessKey || 
       form.watch("secretKey") !== bucket.secretKey ||
       form.watch("endpoint") !== bucket.endpoint ||
       form.watch("region") !== bucket.region);
       
    if (hasChangedCredentials) {
      return (
        <div className="p-3 my-3 bg-yellow-50 text-yellow-800 rounded-md border border-yellow-200 text-sm">
          <p>Note: Changing connection details may require reconnecting to your bucket. If you experience issues after updating, try refreshing the page.</p>
        </div>
      );
    }
    return null;
  };

  if (!bucket) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Bucket Configuration</DialogTitle>
        </DialogHeader>
        
        {renderConnectionNote()}
        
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
                disabled={updateBucketMutation.isPending}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={updateBucketMutation.isPending || form.formState.isSubmitting}
              >
                {updateBucketMutation.isPending ? "Updating..." : "Update Bucket"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
} 