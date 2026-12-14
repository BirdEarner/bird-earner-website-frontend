import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { BirdFeeConfig } from "./bird-fee-config";
import { ServicePriorityConfig } from "./service-priority-config";
import { ImageCropDialog } from "./image-crop-dialog";
import { loadImageURI } from "@/services/api";

const DEFAULT_PRIORITY_CONFIG = {
  immediate: 172800,
  high: 345600,
  standard: 999999999,
};

const DEFAULT_BIRD_FEE = {
  minimumBudget: 0,
  maximumBudget: 0,
  feeStructure: [],
};

export function ServiceDialog({ open, onClose, service, onSave }) {
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    description: "",
    image: null,
    showOnHome: false,
    homeOrder: 0,
    priorityConfig: DEFAULT_PRIORITY_CONFIG,
    birdFee: DEFAULT_BIRD_FEE,
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [birdFeeValid, setBirdFeeValid] = useState(true);
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState(null);

  useEffect(() => {
    if (service) {
      setFormData({
        name: service.name || "",
        category: service.category || "",
        description: service.description || "",
        image: null,
        showOnHome: Boolean(service.showOnHome),
        homeOrder: Number(service.homeOrder) || 0,
        priorityConfig: service.priorityConfig || DEFAULT_PRIORITY_CONFIG,
        birdFee: service.birdFee || DEFAULT_BIRD_FEE,
      });
      setImagePreview(service.imageUrl || null);
    } else {
      setFormData({
        name: "",
        category: "",
        description: "",
        image: null,
        showOnHome: false,
        homeOrder: 0,
        priorityConfig: DEFAULT_PRIORITY_CONFIG,
        birdFee: DEFAULT_BIRD_FEE,
      });
      setImagePreview(null);
    }
  }, [service]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToCrop(reader.result);
        setCropDialogOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (croppedFile, croppedUrl) => {
    setFormData((prev) => ({
      ...prev,
      image: croppedFile,
    }));
    setImagePreview(croppedUrl);
    setCropDialogOpen(false);
    setImageToCrop(null);
  };

  const handleCropCancel = () => {
    setCropDialogOpen(false);
    setImageToCrop(null);
  };

  const handlePriorityConfigChange = (config) => {
    setFormData((prev) => ({
      ...prev,
      priorityConfig: config,
    }));
  };

  const handleBirdFeeChange = (config, valid) => {
    setFormData((prev) => ({
      ...prev,
      birdFee: config,
    }));
    setBirdFeeValid(typeof valid === 'boolean' ? valid : true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!birdFeeValid) {
      alert('Please fix Bird Fee configuration errors before saving.');
      return;
    }
    const submitData = new FormData();
    submitData.append("name", formData.name);
    submitData.append("category", formData.category);
    submitData.append("description", formData.description);
    submitData.append("priorityConfig", JSON.stringify(formData.priorityConfig));
    submitData.append("birdFee", JSON.stringify(formData.birdFee));
    submitData.append("showOnHome", String(Boolean(formData.showOnHome)));
    submitData.append(
      "homeOrder",
      String(Number.parseInt(formData.homeOrder, 10) || 0)
    );
    if (formData.image) {
      submitData.append("image", formData.image);
    }

    onSave(submitData);
  };

  const previewSrc = imagePreview ? loadImageURI(imagePreview) : null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-2rem)] max-w-2xl overflow-y-auto">
        <DialogHeader className="sticky top-0 z-10 pt-4">
          <DialogTitle>
            {service ? "Edit Service" : "Add New Service"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Service Name</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value) =>
                  handleInputChange({ target: { name: "category", value } })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FREELANCE">Remote job</SelectItem>
                  <SelectItem value="HOUSEHOLD">On-site job</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={4}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="image">Service Image</Label>
            <Input
              id="image"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
            />
            <div className="rounded-lg bg-gray-50 border p-3 text-xs text-gray-600 space-y-1">
              <p className="font-medium text-gray-800">Image size</p>
              <p>Use a square image (1 : 1). Upload 800 × 800 px or larger.</p>
              <p>The crop tool saves exactly 800 × 800 px.</p>
              <p>
                Keep the subject in the middle of the square. The app shows the
                middle part in a small 90 × 90 tile on the home page and in
                square cards in the service list.
              </p>
            </div>

            {previewSrc && (
              <div className="mt-3 flex flex-wrap items-end gap-4 sm:gap-5">
                <figure className="space-y-1">
                  <div className="h-28 w-28 overflow-hidden rounded-xl border bg-gray-100 sm:h-40 sm:w-40">
                    <img
                      src={previewSrc}
                      alt="Square preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="text-xs text-gray-500">
                    Square (1 : 1)
                  </figcaption>
                </figure>

                <figure className="space-y-1 text-center">
                  <div className="w-[90px] h-[90px] overflow-hidden rounded-[22px] border bg-gray-100">
                    <img
                      src={previewSrc}
                      alt="Home page preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="text-xs text-gray-500">
                    Home page (90 × 90)
                  </figcaption>
                </figure>

                <figure className="space-y-1 text-center">
                  <div className="h-[92px] w-[120px] overflow-hidden rounded-xl border bg-gray-100 sm:h-[115px] sm:w-[150px]">
                    <img
                      src={previewSrc}
                      alt="Service card preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="text-xs text-gray-500">
                    Service card
                  </figcaption>
                </figure>
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-lg border p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Label htmlFor="showOnHome">Show on home page</Label>
                <p className="text-xs text-gray-500 mt-1">
                  The client home page shows only the services you mark here.
                  Leave it off to keep the service in the full list only.
                </p>
              </div>
              <input
                id="showOnHome"
                name="showOnHome"
                type="checkbox"
                className="mt-1 h-5 w-5 accent-purple-600"
                checked={formData.showOnHome}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    showOnHome: e.target.checked,
                  }))
                }
              />
            </div>

            <p className="text-xs text-gray-500">
              To set the home page order, use the “Home page services” table on
              the Services page. Drag the rows there to change the order.
            </p>
          </div>

          <ServicePriorityConfig
            config={formData.priorityConfig}
            onChange={handlePriorityConfigChange}
          />

          <BirdFeeConfig
            config={formData.birdFee}
            onChange={handleBirdFeeChange}
          />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>

        <ImageCropDialog
          open={cropDialogOpen}
          onClose={handleCropCancel}
          imageSrc={imageToCrop}
          onCropComplete={handleCropComplete}
          aspectRatio={1}
        />
      </DialogContent>
    </Dialog>
  );
}
