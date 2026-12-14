"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { useAdminAuth } from "@/hooks/AdminAuthContext";
import { adminHomePromoApi, adminOfferApi, adminServiceApi, loadImageURI } from "@/services/api";
import { ImagePlus, Loader2, Pencil, Plus, Trash2, Ticket } from "lucide-react";

const emptyForm = () => ({
  placement: "BANNER",
  title: "",
  subtitle: "",
  badge: "",
  ctaLabel: "Book now",
  imageUrl: "",
  backgroundColor: "#F3EAFF",
  textColor: "#101114",
  accentColor: "#7B2CFF",
  sortOrder: 0,
  isActive: true,
  startsAt: "",
  endsAt: "",
  serviceId: "",
  serviceType: "",
  prefillJobTitle: "",
  prefillJobDescription: "",
  prefillBudget: "",
  prefillJobType: "",
  prefillPaymentMethod: "",
  prefillSkills: "",
});

const emptyOfferForm = () => ({
  code: "",
  serviceId: "",
  amountType: "LUMPSUM",
  amount: "",
  minBooking: "0",
  maxDiscount: "",
  isActive: true,
});

export default function HomePromosPage() {
  const { getToken } = useAdminAuth();
  const { toast } = useToast();
  const [promos, setPromos] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [offers, setOffers] = useState([]);
  const [promoMode, setPromoMode] = useState("prefill"); // "prefill" | "scratch"
  const [editingOffer, setEditingOffer] = useState(null);
  const [offerForm, setOfferForm] = useState(emptyOfferForm());
  const [offerSaving, setOfferSaving] = useState(false);

  const filtered = useMemo(() => {
    const promoCards = promos.map((p) => ({ ...p, cardType: "promo" }));
    const scratchCards = offers.map((o) => ({
      ...o,
      cardType: "scratch",
      placement: o.placement === "BANNER" ? "BANNER" : "OFFER_CARD",
    }));
    const merged = [...promoCards, ...scratchCards];
    return filter === "ALL"
      ? merged
      : merged.filter((c) => c.placement === filter);
  }, [promos, offers, filter]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const token = getToken();
      const [promoRes, serviceRes, offerRes] = await Promise.all([
        adminHomePromoApi.list(token),
        adminServiceApi.getAllServices({ token, page: 1, limit: 200 }),
        adminOfferApi.list(token),
      ]);
      setPromos(promoRes?.data?.promos || []);
      setServices(serviceRes?.data?.services || []);
      setOffers(offerRes?.data?.offers || []);
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to load home promos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [getToken, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setImageFile(null);
    setPreviewUrl("");
    setPromoMode("prefill");
    setEditingOffer(null);
    setOfferForm(emptyOfferForm());
    setDialogOpen(true);
  };

  const openEdit = (promo) => {
    setEditing(promo);
    setForm({
      placement: promo.placement || "BANNER",
      title: promo.title || "",
      subtitle: promo.subtitle || "",
      badge: promo.badge || "",
      ctaLabel: promo.ctaLabel || "",
      imageUrl: promo.imageUrl || "",
      backgroundColor: promo.backgroundColor || "#F3EAFF",
      textColor: promo.textColor || "#101114",
      accentColor: promo.accentColor || "#7B2CFF",
      sortOrder: promo.sortOrder ?? 0,
      isActive: promo.isActive !== false,
      startsAt: promo.startsAt ? String(promo.startsAt).slice(0, 16) : "",
      endsAt: promo.endsAt ? String(promo.endsAt).slice(0, 16) : "",
      serviceId: promo.serviceId || "",
      serviceType: promo.serviceType || "",
      prefillJobTitle: promo.prefillJobTitle || "",
      prefillJobDescription: promo.prefillJobDescription || "",
      prefillBudget: promo.prefillBudget || "",
      prefillJobType: promo.prefillJobType || "",
      prefillPaymentMethod: promo.prefillPaymentMethod || "",
      prefillSkills: Array.isArray(promo.prefillSkills)
        ? promo.prefillSkills.join(", ")
        : promo.prefillSkills || "",
    });
    setImageFile(null);
    setPreviewUrl(promo.imageUrl ? loadImageURI(promo.imageUrl) : "");
    setPromoMode("prefill");
    setDialogOpen(true);
  };

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "serviceId") {
        const selected = services.find((s) => s.id === value);
        if (selected) {
          next.serviceType =
            selected.category === "HOUSEHOLD" ? "household" : "freelance";
          if (!next.prefillJobType) {
            next.prefillJobType =
              selected.category === "HOUSEHOLD" ? "On-site" : "Remote";
          }
        } else {
          next.serviceType = "";
        }
      }
      return next;
    });
  };

  const onPickImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (promoMode === "scratch") {
      await handleOfferSave();
      return;
    }
    if (!form.title.trim()) {
      toast({
        title: "Validation",
        description: "Title is required",
        variant: "destructive",
      });
      return;
    }
    try {
      setSaving(true);
      const token = getToken();
      const payload = {
        ...form,
        sortOrder: Number(form.sortOrder) || 0,
        startsAt: form.startsAt || null,
        endsAt: form.endsAt || null,
        serviceId: form.serviceId || null,
        prefillSkills: form.prefillSkills
          ? form.prefillSkills.split(",").map((s) => s.trim()).filter(Boolean)
          : null,
      };

      if (editing) {
        await adminHomePromoApi.update(token, editing.id, payload, imageFile);
        toast({ title: "Updated", description: "Home promo saved." });
      } else {
        await adminHomePromoApi.create(token, payload, imageFile);
        toast({ title: "Created", description: "Home promo created." });
      }
      setDialogOpen(false);
      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to save",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this promo?")) return;
    try {
      const token = getToken();
      await adminHomePromoApi.remove(token, id);
      toast({ title: "Deleted", description: "Home promo removed." });
      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete",
        variant: "destructive",
      });
    }
  };

  const openEditOffer = (offer) => {
    setEditingOffer(offer);
    setOfferForm({
      code: offer.code || "",
      serviceId: offer.serviceId || "",
      amountType: offer.amountType || "LUMPSUM",
      amount: offer.amount ?? "",
      minBooking: offer.minBooking ?? "0",
      maxDiscount: offer.maxDiscount ?? "",
      isActive: offer.isActive !== false,
    });
    setForm((p) => ({
      ...p,
      placement: offer.placement === "BANNER" ? "BANNER" : "OFFER_CARD",
    }));
    setPromoMode("scratch");
    setDialogOpen(true);
  };

  const handleOfferSave = async () => {
    if (!offerForm.code.trim() || !/^[A-Za-z0-9_-]{3,50}$/.test(offerForm.code.trim())) {
      toast({
        title: "Validation",
        description: "Code must be 3-50 characters (letters, numbers, - or _)",
        variant: "destructive",
      });
      return;
    }
    if (!offerForm.serviceId) {
      toast({
        title: "Validation",
        description: "Select a service for this coupon",
        variant: "destructive",
      });
      return;
    }
    const amount = parseFloat(offerForm.amount);
    if (!amount || amount <= 0) {
      toast({
        title: "Validation",
        description: "Enter a discount amount greater than 0",
        variant: "destructive",
      });
      return;
    }
    try {
      setOfferSaving(true);
      const token = getToken();
      const payload = {
        code: offerForm.code.trim().toUpperCase(),
        serviceId: offerForm.serviceId,
        amountType: offerForm.amountType,
        amount,
        minBooking: parseFloat(offerForm.minBooking) || 0,
        maxDiscount: offerForm.maxDiscount
          ? parseFloat(offerForm.maxDiscount)
          : null,
        placement: form.placement === "BANNER" ? "BANNER" : "OFFER_CARD",
        isActive: offerForm.isActive,
      };
      if (editingOffer) {
        await adminOfferApi.update(token, editingOffer.id, payload);
        toast({ title: "Updated", description: "Scratch card offer saved." });
      } else {
        await adminOfferApi.create(token, payload);
        toast({ title: "Created", description: "Scratch card offer created." });
      }
      setDialogOpen(false);
      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to save offer",
        variant: "destructive",
      });
    } finally {
      setOfferSaving(false);
    }
  };

  const handleOfferToggle = async (offer) => {
    try {
      const token = getToken();
      await adminOfferApi.update(token, offer.id, { isActive: !offer.isActive });
      toast({
        title: offer.isActive ? "Deactivated" : "Activated",
        description: `${offer.code} ${offer.isActive ? "hidden from" : "shown on"} Client Home.`,
      });
      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to update offer",
        variant: "destructive",
      });
    }
  };

  const handleOfferDelete = async (id) => {
    if (!confirm("Delete this scratch card offer? Already-revealed coupons stay valid.")) return;
    try {
      const token = getToken();
      await adminOfferApi.remove(token, id);
      toast({ title: "Deleted", description: "Scratch card offer removed." });
      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete offer",
        variant: "destructive",
      });
    }
  };

  const offerDiscountLabel = (offer) => {
    if (offer.amountType === "PERCENT") {
      return `${offer.amount}% OFF${offer.maxDiscount ? ` (max ₹${offer.maxDiscount})` : ""}`;
    }
    return `₹${offer.amount} OFF`;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-purple-900">Home Promos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure Client Home banners (16:9 images) and Offers &amp; Discounts cards.
            Taps open Job Requirements with optional prefills.
          </p>
        </div>
        <Button onClick={openCreate} className="bg-purple-700 hover:bg-purple-800">
          <Plus className="w-4 h-4 mr-2" />
          Add promo
        </Button>
      </div>

      <div className="flex gap-2">
        {["ALL", "BANNER", "OFFER_CARD"].map((key) => (
          <Button
            key={key}
            variant={filter === key ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(key)}
            className={filter === key ? "bg-purple-700" : ""}
          >
            {key === "ALL" ? "All" : key === "BANNER" ? "Banners" : "Offer cards"}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-purple-700" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-purple-200 p-10 text-center text-muted-foreground">
          No cards yet. Add a banner, offer card or scratch card offer to show on Client Home.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((promo) =>
            promo.cardType === "scratch" ? (
              <div
                key={promo.id}
                className="rounded-xl border border-purple-100 bg-white overflow-hidden shadow-sm"
              >
                <div className="aspect-video bg-purple-700 relative flex items-center justify-center">
                  <div className="text-center px-4">
                    <span className="inline-block rounded-md bg-white/15 border border-white/30 text-white text-lg font-bold px-4 py-2 tracking-widest">
                      {promo.code}
                    </span>
                    <p className="text-white text-sm font-semibold mt-2">
                      {offerDiscountLabel(promo)}
                    </p>
                  </div>
                  <span className="absolute top-2 left-2 text-[10px] font-bold uppercase bg-black/60 text-white px-2 py-1 rounded">
                    {promo.placement === "BANNER" ? "Banner" : "Offer card"}
                  </span>
                  {!promo.isActive && (
                    <span className="absolute top-2 right-2 text-[10px] font-bold uppercase bg-red-600 text-white px-2 py-1 rounded">
                      Inactive
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <h3 className="font-semibold text-purple-950">
                    {promo.serviceName || "Scratch card offer"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Scratch to reveal · one per client · single-use
                    {promo.minBooking > 0 ? ` · Min booking ₹${promo.minBooking}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" variant="outline" onClick={() => openEditOffer(promo)}>
                      <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOfferToggle(promo)}
                    >
                      {promo.isActive ? "Disable" : "Enable"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 border-red-200"
                      onClick={() => handleOfferDelete(promo.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
            <div
              key={promo.id}
              className="rounded-xl border border-purple-100 bg-white overflow-hidden shadow-sm"
            >
              <div
                className="aspect-video bg-purple-50 relative"
                style={{ backgroundColor: promo.backgroundColor || "#F3EAFF" }}
              >
                {promo.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={loadImageURI(promo.imageUrl)}
                    alt={promo.title}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-purple-300">
                    <ImagePlus className="w-10 h-10" />
                  </div>
                )}
                <span className="absolute top-2 left-2 text-[10px] font-bold uppercase bg-black/60 text-white px-2 py-1 rounded">
                  {promo.placement === "BANNER" ? "Banner" : "Offer card"}
                </span>
                {!promo.isActive && (
                  <span className="absolute top-2 right-2 text-[10px] font-bold uppercase bg-red-600 text-white px-2 py-1 rounded">
                    Inactive
                  </span>
                )}
              </div>
              <div className="p-4 space-y-2">
                <h3 className="font-semibold text-purple-950">{promo.title}</h3>
                {promo.subtitle && (
                  <p className="text-sm text-muted-foreground line-clamp-2">{promo.subtitle}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Order {promo.sortOrder}
                  {promo.serviceName ? ` · Service: ${promo.serviceName}` : ""}
                  {promo.prefillJobTitle ? ` · Prefill title` : ""}
                </p>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => openEdit(promo)}>
                    <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-600 border-red-200"
                    onClick={() => handleDelete(promo.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                  </Button>
                </div>
              </div>
            </div>
            )
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {promoMode === "scratch"
                ? editingOffer
                  ? "Edit scratch offer"
                  : "Add scratch offer"
                : editing
                ? "Edit home promo"
                : "Add home promo"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Placement</Label>
                <select
                  className="w-full h-10 rounded-md border px-3 text-sm"
                  value={form.placement}
                  onChange={(e) => updateField("placement", e.target.value)}
                >
                  <option value="BANNER">Banner carousel (16:9)</option>
                  <option value="OFFER_CARD">Offers &amp; Discounts card</option>
                </select>
              </div>
              <div>
                <Label>Sort order</Label>
                <Input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => updateField("sortOrder", e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => updateField("title", e.target.value)} />
            </div>
            <div>
              <Label>Subtitle / description</Label>
              <Textarea
                value={form.subtitle}
                onChange={(e) => updateField("subtitle", e.target.value)}
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Badge</Label>
                <Input
                  placeholder="e.g. 10 mins"
                  value={form.badge}
                  onChange={(e) => updateField("badge", e.target.value)}
                />
              </div>
              <div>
                <Label>CTA label</Label>
                <Input
                  placeholder="Book now"
                  value={form.ctaLabel}
                  onChange={(e) => updateField("ctaLabel", e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label>
                Image {form.placement === "BANNER" ? "(recommended 16:9)" : "(optional)"}
              </Label>
              <Input type="file" accept="image/*" onChange={onPickImage} className="mt-1" />
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="mt-2 w-full aspect-video object-contain bg-purple-50 rounded-lg border"
                />
              ) : null}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Background</Label>
                <Input
                  type="color"
                  value={form.backgroundColor || "#F3EAFF"}
                  onChange={(e) => updateField("backgroundColor", e.target.value)}
                />
              </div>
              <div>
                <Label>Text</Label>
                <Input
                  type="color"
                  value={form.textColor || "#101114"}
                  onChange={(e) => updateField("textColor", e.target.value)}
                />
              </div>
              <div>
                <Label>Accent</Label>
                <Input
                  type="color"
                  value={form.accentColor || "#7B2CFF"}
                  onChange={(e) => updateField("accentColor", e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Starts at</Label>
                <Input
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => updateField("startsAt", e.target.value)}
                />
              </div>
              <div>
                <Label>Ends at</Label>
                <Input
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) => updateField("endsAt", e.target.value)}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => updateField("isActive", e.target.checked)}
              />
              Active on Client Home
            </label>

            <div className="rounded-lg border border-purple-100 bg-purple-50/50 p-4 space-y-3">
              <h4 className="font-semibold text-purple-900 text-sm">Choose an option</h4>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPromoMode("prefill")}
                  className={`rounded-lg border px-3 py-3 text-left text-sm font-semibold transition ${
                    promoMode === "prefill"
                      ? "border-purple-600 bg-purple-100 text-purple-900 shadow-sm"
                      : "border-gray-200 bg-white text-gray-600 hover:border-purple-300"
                  }`}
                >
                  Job Requirements prefill (on tap)
                </button>
                <button
                  type="button"
                  onClick={() => setPromoMode("scratch")}
                  className={`rounded-lg border px-3 py-3 text-left text-sm font-semibold transition flex items-center gap-2 ${
                    promoMode === "scratch"
                      ? "border-purple-600 bg-purple-100 text-purple-900 shadow-sm"
                      : "border-gray-200 bg-white text-gray-600 hover:border-purple-300"
                  }`}
                >
                  <Ticket className="w-4 h-4 shrink-0" />
                  Scratch Card Offers
                </button>
              </div>
            </div>

            {promoMode === "prefill" ? (
            <div className="rounded-lg border border-purple-100 bg-purple-50/50 p-4 space-y-3">
              <h4 className="font-semibold text-purple-900 text-sm">
                Job Requirements prefill (on tap)
              </h4>
              <div>
                <Label>Linked service</Label>
                <select
                  className="w-full h-10 rounded-md border px-3 text-sm bg-white"
                  value={form.serviceId}
                  onChange={(e) => updateField("serviceId", e.target.value)}
                >
                  <option value="">None</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.category})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Prefill job title</Label>
                  <Input
                    value={form.prefillJobTitle}
                    onChange={(e) => updateField("prefillJobTitle", e.target.value)}
                  />
                </div>
                <div>
                  <Label>Prefill budget</Label>
                  <Input
                    value={form.prefillBudget}
                    onChange={(e) => updateField("prefillBudget", e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Prefill description</Label>
                <Textarea
                  rows={2}
                  value={form.prefillJobDescription}
                  onChange={(e) => updateField("prefillJobDescription", e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Job type</Label>
                  <select
                    className="w-full h-10 rounded-md border px-3 text-sm bg-white"
                    value={form.prefillJobType}
                    onChange={(e) => updateField("prefillJobType", e.target.value)}
                  >
                    <option value="">Default from service</option>
                    <option value="Remote">Remote</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
                <div>
                  <Label>Payment method</Label>
                  <select
                    className="w-full h-10 rounded-md border px-3 text-sm bg-white"
                    value={form.prefillPaymentMethod}
                    onChange={(e) => updateField("prefillPaymentMethod", e.target.value)}
                  >
                    <option value="">No change</option>
                    <option value="PLATFORM">PLATFORM</option>
                    <option value="CASH">CASH</option>
                  </select>
                </div>
              </div>
              <div>
                <Label>Skills (comma-separated)</Label>
                <Input
                  placeholder="Cleaning, Plumbing"
                  value={form.prefillSkills}
                  onChange={(e) => updateField("prefillSkills", e.target.value)}
                />
              </div>
            </div>
            ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 space-y-3">
              <h4 className="font-semibold text-purple-900 text-sm flex items-center gap-2">
                <Ticket className="w-4 h-4" /> Scratch Card Offers
              </h4>
              <p className="text-xs text-muted-foreground">
                Service-specific coupons shown as scratch cards on Client Home.
                Reveal by scratching to add the coupon; one per client, single-use.
                Existing scratch cards are managed from the cards in the grid on this page.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Coupon code *</Label>
                  <Input
                    placeholder="e.g. CLEAN20"
                    value={offerForm.code}
                    onChange={(e) =>
                      setOfferForm((p) => ({ ...p, code: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <Label>Service *</Label>
                  <select
                    className="w-full h-10 rounded-md border px-3 text-sm bg-white"
                    value={offerForm.serviceId}
                    onChange={(e) =>
                      setOfferForm((p) => ({ ...p, serviceId: e.target.value }))
                    }
                  >
                    <option value="">Select service…</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.category})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Discount type *</Label>
                  <select
                    className="w-full h-10 rounded-md border px-3 text-sm bg-white"
                    value={offerForm.amountType}
                    onChange={(e) =>
                      setOfferForm((p) => ({ ...p, amountType: e.target.value }))
                    }
                  >
                    <option value="LUMPSUM">Flat ₹ off</option>
                    <option value="PERCENT">% off</option>
                  </select>
                </div>
                <div>
                  <Label>
                    {offerForm.amountType === "PERCENT" ? "Percent *" : "Amount ₹ *"}
                  </Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder={offerForm.amountType === "PERCENT" ? "20" : "50"}
                    value={offerForm.amount}
                    onChange={(e) =>
                      setOfferForm((p) => ({ ...p, amount: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <Label>Min booking ₹</Label>
                  <Input
                    type="number"
                    min="0"
                    value={offerForm.minBooking}
                    onChange={(e) =>
                      setOfferForm((p) => ({ ...p, minBooking: e.target.value }))
                    }
                  />
                </div>
              </div>

              {offerForm.amountType === "PERCENT" && (
                <div>
                  <Label>Max discount ₹ (optional)</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Cap for % discounts"
                    value={offerForm.maxDiscount}
                    onChange={(e) =>
                      setOfferForm((p) => ({ ...p, maxDiscount: e.target.value }))
                    }
                  />
                </div>
              )}

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={offerForm.isActive}
                  onChange={(e) =>
                    setOfferForm((p) => ({ ...p, isActive: e.target.checked }))
                  }
                />
                Active (show as a scratch card on Client Home)
              </label>
            </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || offerSaving}
              className="bg-purple-700 hover:bg-purple-800"
            >
              {saving || offerSaving ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              {promoMode === "scratch"
                ? editingOffer
                  ? "Save changes"
                  : "Create"
                : editing
                ? "Save changes"
                : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
