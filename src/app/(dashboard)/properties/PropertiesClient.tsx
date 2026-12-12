"use client";

import React, { useState, useTransition, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Plus,
  Search,
  MapPin,
  Tag,
  DollarSign,
  TrendingUp,
  Globe,
  Trash2,
  Eye,
  Sliders,
  CheckCircle,
  Clock,
  Layers,
  Sparkles,
  ExternalLink,
  Edit,
  X,
  ChevronLeft,
  ChevronRight,
  FolderLock,
  UserCheck,
  CheckCircle2,
  Loader2,
  FileText,
  RotateCcw,
} from "lucide-react";
import { TrashToggleButton } from "@/components/ui/TrashToggleButton";
import { SsrPropertyItem } from "@/services/propertyService";
import { SsrMasterOption } from "@/services/masterService";
import { SafeUser } from "@/types";
import { toast } from "sonner";
import { uploadFileWithProgress, isPdfAsset } from "@/lib/uploadWithProgress";
import { BrochurePreviewModal } from "@/components/common/BrochurePreviewModal";
import {
  MapPreviewModal,
  extractGoogleMapsEmbedSrc,
} from "@/components/common/MapPreviewModal";
import { SocialMediaLinksInput } from "@/components/common/SocialMediaLinksInput";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  InfiniteScrollSelect,
  SelectOption,
} from "@/components/ui/InfiniteScrollSelect";
import { SearchSelect } from "@/components/ui/SearchSelect";
import { DateRangeFilter } from "@/app/componets/ui/DateRangeFilter";
import {
  ExportReportFormat,
  ExportReportMenu,
} from "@/components/ui/ExportReportMenu";
import { fetchAllPaginatedExportItems } from "@/lib/export/tabularReportExport";
import {
  ExportableProperty,
  exportPropertiesReport,
} from "@/lib/export/realEstateModuleExports";
import {
  DEFAULT_PROPERTY_FORM_DATA,
  PropertyFloorPlanItem,
  PropertyFormValues,
  extractPropertyFormState,
  getExtraSavedAmenities,
  getPropertyAreaMeta,
  inferPropertyCategory,
  isAmenitySelected,
  isPlotPropertyType,
  resolveMatchingSelectValue,
  shouldHideResidentialSpecsSection,
  toggleAmenitySelection,
  validateGoogleMapsEmbedInput,
} from "@/lib/propertyFormHelpers";
import { useAuth } from "@/components/providers/AuthProvider";
import { hasPermission } from "@/policies/permissionPolicy";
import { RestorePromptModal } from "@/components/ui/RestorePromptModal";
import { useRestorePrompt } from "@/hooks/useRestorePrompt";

interface PropertiesClientProps {
  initialProperties: SsrPropertyItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  masterOptions?: SsrMasterOption[];
  currentUser: SafeUser;
  roleSlug: string;
}

export function PropertiesClient({
  initialProperties,
  pagination,
  masterOptions = [],
  currentUser,
  roleSlug,
}: PropertiesClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const { role } = useAuth();
  const canCreateProperty = hasPermission(role, "properties", "create");
  const canEditProperty = hasPermission(role, "properties", "edit");
  const canDeleteProperty = hasPermission(role, "properties", "delete");
  const canExportProperty = hasPermission(role, "properties", "export");
  const canPublishProperty = hasPermission(role, "properties", "publish");
  const showTrash = searchParams.get("deleted") === "true";
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const {
    pendingRestore,
    restoring,
    checkSoftDeletedConflict,
    confirmRestore,
    cancelRestore,
  } = useRestorePrompt(async () => {
    setIsCreateModalOpen(false);
    toast.success("Property restored successfully");
    startTransition(() => {
      router.refresh();
    });
  });

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [categoryFilter, setCategoryFilter] = useState(
    searchParams.get("category") || "ALL",
  );
  const [transTypeFilter, setTransTypeFilter] = useState(
    searchParams.get("transactionType") || "ALL",
  );
  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") || "ALL",
  );

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [exportingFormat, setExportingFormat] =
    useState<ExportReportFormat | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Status & Client Allocation Modal state (like Project Section)
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [statusTargetProperty, setStatusTargetProperty] = useState<any>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [expandedTextCells, setExpandedTextCells] = useState<Record<string, boolean>>({});
  const toggleTextCell = (key: string) =>
    setExpandedTextCells((prev) => ({ ...prev, [key]: !prev[key] }));
  const [propertyStatusForm, setPropertyStatusForm] = useState({
    status: "Available",
    clientId: "",
    notes: "",
  });
  const [clientsList, setClientsList] = useState<any[]>([]);
  const [clientSelectionMode, setClientSelectionMode] = useState<"existing" | "new">("existing");
  const [newClientForm, setNewClientForm] = useState({
    clientName: "",
    phone: "",
    email: "",
    address: "",
    companyName: "",
    status: "Active",
    notes: "",
  });

  const fetchClients = async () => {
    try {
      const res = await fetch("/api/clients?limit=50");
      const json = await res.json();
      if (res.ok && json.data) {
        setClientsList(json.data);
      }
    } catch {
      // ignore
    }
  };

  const handleOpenStatusModal = (property: any) => {
    setStatusTargetProperty(property);
    setPropertyStatusForm({
      status: property.status || "Available",
      clientId: "",
      notes: "",
    });
    setClientSelectionMode("existing");
    setNewClientForm({
      clientName: "",
      phone: "",
      email: "",
      address: "",
      companyName: "",
      status: "Active",
      notes: "",
    });
    fetchClients();
    setIsStatusModalOpen(true);
  };

  const handleUpdatePropertyStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusTargetProperty) return;

    try {
      setIsUpdatingStatus(true);
      let targetClientId = propertyStatusForm.clientId;

      // If user chose "new client", register the client in CRM first
      if (
        (propertyStatusForm.status === "Booked" ||
          propertyStatusForm.status === "Sold" ||
          propertyStatusForm.status === "Hold" ||
          propertyStatusForm.status === "Rented" ||
          propertyStatusForm.status === "Leased") &&
        clientSelectionMode === "new"
      ) {
        if (!newClientForm.clientName.trim() || !newClientForm.phone.trim()) {
          toast.error("New client name and phone are required");
          setIsUpdatingStatus(false);
          return;
        }

        const clientRes = await fetch("/api/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newClientForm),
        });
        const clientJson = await clientRes.json();
        if (!clientRes.ok || !clientJson.data?._id) {
          throw new Error(clientJson.message || clientJson.error || "Failed to register new client");
        }
        targetClientId = clientJson.data._id;
        toast.success(`Client ${clientJson.data.clientName} registered in CRM!`);
      }

      const res = await fetch(`/api/properties/${statusTargetProperty._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...propertyStatusForm,
          clientId: targetClientId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update property status");

      toast.success(
        `Property ${statusTargetProperty.propertyId} status updated to ${propertyStatusForm.status}! Added to Client Track Record.`
      );
      setIsStatusModalOpen(false);
      setStatusTargetProperty(null);
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to update status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Owners list for linking dropdown with Infinite Scroll & Search
  const [ownerOptions, setOwnerOptions] = useState<SelectOption[]>([]);
  const [ownerSearch, setOwnerSearch] = useState("");
  const [ownerPage, setOwnerPage] = useState(1);
  const [ownerHasNextPage, setOwnerHasNextPage] = useState(false);
  const [ownerIsLoading, setOwnerIsLoading] = useState(false);
  const [ownerIsFetchingNextPage, setOwnerIsFetchingNextPage] = useState(false);
  const [selectedOwnerLabel, setSelectedOwnerLabel] = useState("");

  // Live Master Options state (initially populated via SSR, refreshed from API on demand)
  const [liveMasterOptions, setLiveMasterOptions] = useState<SsrMasterOption[]>(masterOptions);
  const [isMastersLoading, setIsMastersLoading] = useState(false);

  // Function to dynamically refresh all master settings from API in a single unified hit
  const refreshMasterOptions = async (): Promise<SsrMasterOption[]> => {
    try {
      setIsMastersLoading(true);
      const res = await fetch("/api/masters?limit=1000", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.data) && json.data.length > 0) {
          setLiveMasterOptions(json.data);
          return json.data;
        }
      }
    } catch (err) {
      console.error("Error refreshing master options:", err);
    } finally {
      setIsMastersLoading(false);
    }
    return liveMasterOptions;
  };

  const ownersFetchedRef = useRef(false);

  // Fetch owners with pagination & search
  const fetchOwners = async (page: number, search: string, append = false) => {
    if (page === 1) {
      setOwnerIsLoading(true);
    } else {
      setOwnerIsFetchingNextPage(true);
    }

    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (search.trim()) q.set("search", search.trim());

      const res = await fetch(`/api/owners?${q.toString()}`);
      const json = await res.json();

      if (json.data && Array.isArray(json.data)) {
        const formatted: SelectOption[] = json.data.map((o: any) => ({
          value: o._id,
          label: `${o.name} (${o.mobile})`,
        }));

        setOwnerOptions((prev) => (append ? [...prev, ...formatted] : formatted));
        const totalPages = json.meta?.totalPages || 1;
        setOwnerHasNextPage(page < totalPages);
        setOwnerPage(page);
        ownersFetchedRef.current = true;
      }
    } catch (err) {
      console.error("Failed to load owners:", err);
    } finally {
      setOwnerIsLoading(false);
      setOwnerIsFetchingNextPage(false);
    }
  };

  // Trigger search change
  const handleOwnerSearchChange = useCallback((newSearch: string) => {
    setOwnerSearch(newSearch);
    fetchOwners(1, newSearch, false);
  }, []);

  // Trigger fetch next page
  const handleOwnerFetchNextPage = () => {
    if (!ownerIsFetchingNextPage && ownerHasNextPage) {
      fetchOwners(ownerPage + 1, ownerSearch, true);
    }
  };

  // Fetch owners on-demand when dropdown is opened (lazy load)
  const handleOwnerOpen = () => {
    if (!ownersFetchedRef.current && ownerOptions.length === 0) {
      fetchOwners(1, ownerSearch, false);
    }
  };

  // Form State
  const [formData, setFormData] = useState<PropertyFormValues>(
    DEFAULT_PROPERTY_FORM_DATA,
  );
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(
    null,
  );
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isLoadingEditData, setIsLoadingEditData] = useState(false);
  const activeEditPropertyIdRef = useRef<string | null>(null);
  const [togglingPublishPropertyId, setTogglingPublishPropertyId] = useState<string | null>(null);

  // Image Preview Modal State
  const [previewMedia, setPreviewMedia] = useState<{
    title: string;
    propertyId: string;
    images: string[];
    currentIndex: number;
  } | null>(null);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [selectedFeaturedImage, setSelectedFeaturedImage] = useState<string>("");
  const [hiddenWebsiteImages, setHiddenWebsiteImages] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [floorPlans, setFloorPlans] = useState<PropertyFloorPlanItem[]>([]);
  const [brochureUrl, setBrochureUrl] = useState<string>("");
  const [brochureMimeType, setBrochureMimeType] = useState<string>("");
  const [imageUploadProgress, setImageUploadProgress] = useState<number | null>(null);
  const [floorPlanUploadProgress, setFloorPlanUploadProgress] = useState<number | null>(null);
  const [brochureUploadProgress, setBrochureUploadProgress] = useState<number | null>(null);
  const [brochurePreviewModal, setBrochurePreviewModal] = useState<{
    title: string;
    url: string;
    mimeType?: string;
  } | null>(null);
  const [mapPreviewModal, setMapPreviewModal] = useState<{
    title: string;
    subtitle?: string;
    embedUrl: string;
  } | null>(null);
  const [isUploadingFloorPlan, setIsUploadingFloorPlan] = useState(false);
  const [isUploadingBrochure, setIsUploadingBrochure] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Master Settings Options Extracted & Filtered from liveMasterOptions
  const propertyTypeSelectOptions: SelectOption[] = useMemo(() => {
    const active = liveMasterOptions
      .filter((o) => o.category === "property_types" && o.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    if (active.length > 0) {
      return active.map((o) => ({
        value: o.value,
        label:
          o.value === "na_plot" || o.label.trim().toLowerCase() === "na plot"
            ? "Commercial Plot"
            : o.label,
      }));
    }
    return [
      { value: "apartment", label: "Apartment" },
      { value: "villa", label: "Villa" },
      { value: "penthouse", label: "Penthouse" },
      { value: "office_space", label: "Office Space" },
      { value: "retail_shop", label: "Retail Shop" },
      { value: "residential_plot", label: "Residential Plot" },
    ];
  }, [liveMasterOptions]);

  const transactionTypeSelectOptions: SelectOption[] = useMemo(() => {
    const active = liveMasterOptions
      .filter((o) => o.category === "transaction_types" && o.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    if (active.length > 0) {
      return active.map((o) => ({ value: o.label, label: o.label }));
    }
    return [
      { value: "Sale", label: "Sale" },
      { value: "Rent", label: "Rent" },
      { value: "Lease", label: "Lease" },
    ];
  }, [liveMasterOptions]);

  const propertyStatusSelectOptions: SelectOption[] = useMemo(() => {
    const active = liveMasterOptions
      .filter((o) => o.category === "property_statuses" && o.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    if (active.length > 0) {
      return active.map((o) => ({ value: o.label, label: o.label }));
    }
    return [
      { value: "Available", label: "Available" },
      { value: "Hold", label: "Hold" },
      { value: "Sold", label: "Sold" },
      { value: "Rented", label: "Rented" },
      { value: "Archived", label: "Archived" },
    ];
  }, [liveMasterOptions]);

  const furnishingSelectOptions: SelectOption[] = useMemo(() => {
    const active = liveMasterOptions
      .filter((o) => o.category === "furnishing_options" && o.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    if (active.length > 0) {
      return active.map((o) => ({ value: o.label, label: o.label }));
    }
    return [
      { value: "Unfurnished", label: "Unfurnished" },
      { value: "Semi-Furnished", label: "Semi-Furnished" },
      { value: "Fully-Furnished", label: "Fully-Furnished" },
    ];
  }, [liveMasterOptions]);

  const amenitiesOptions = liveMasterOptions
    .filter((o) => o.category === "amenities" && o.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const renderAmenitiesChips = (activeColorClass: string) => {
    const baseLabels =
      amenitiesOptions.length > 0
        ? amenitiesOptions.map((opt) => opt.label)
        : [
            "Gym",
            "Swimming Pool",
            "Clubhouse",
            "24/7 Security",
            "Power Backup",
            "Covered Parking",
          ];
    const extraSaved = getExtraSavedAmenities(formData.amenities, baseLabels);
    const chipLabels = [...baseLabels, ...extraSaved];

    return chipLabels.map((label) => {
      const isChecked = isAmenitySelected(formData.amenities, label);
      return (
        <button
          key={label}
          type="button"
          onClick={() =>
            setFormData({
              ...formData,
              amenities: toggleAmenitySelection(formData.amenities, label),
            })
          }
          className={`px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer border ${
            isChecked
              ? activeColorClass
              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
          }`}
        >
          {isChecked ? "✓ " : "+ "}
          {label}
        </button>
      );
    });
  };

  const hideResidentialSpecs = shouldHideResidentialSpecsSection(
    formData.propertyType,
  );

  const renderResidentialSpecsSection = (accent: "blue" | "indigo") => {
    const focusRingClass =
      accent === "indigo" ? "focus:ring-indigo-500" : "focus:ring-blue-500";
    const activeChipClass =
      accent === "indigo"
        ? "bg-indigo-600 text-white border-indigo-600"
        : "bg-blue-600 text-white border-blue-600";

    return (
      <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Furnishing (Master Settings)
          </label>
          <SearchSelect
            value={formData.furnishing}
            onChange={(val) => setFormData({ ...formData, furnishing: val })}
            placeholder="Search / Select Furnishing..."
            options={furnishingSelectOptions}
          />
          <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.showFurnishingOnWebsite}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  showFurnishingOnWebsite: e.target.checked,
                })
              }
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Show on Website</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Bedrooms / BHK
          </label>
          <input
            type="number"
            min="0"
            value={formData.bedrooms}
            onChange={(e) =>
              setFormData({
                ...formData,
                bedrooms: Number(e.target.value),
              })
            }
            className={`w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 ${focusRingClass} bg-white`}
          />
          <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.showBedroomsOnWebsite}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  showBedroomsOnWebsite: e.target.checked,
                })
              }
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Show on Website</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Bathrooms
          </label>
          <input
            type="number"
            min="0"
            value={formData.bathrooms}
            onChange={(e) =>
              setFormData({
                ...formData,
                bathrooms: Number(e.target.value),
              })
            }
            className={`w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 ${focusRingClass} bg-white`}
          />
          <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.showBathroomsOnWebsite}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  showBathroomsOnWebsite: e.target.checked,
                })
              }
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Show on Website</span>
          </label>
        </div>

        <div className="col-span-3">
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Property Amenities (Master Settings)
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 bg-white rounded-lg border border-slate-200">
            {renderAmenitiesChips(activeChipClass)}
          </div>
        </div>
      </div>
    );
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setIsUploading(true);
      setImageUploadProgress(0);
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const uploaded = await uploadFileWithProgress(file, (pct) => {
          const overall = Math.round(((i + pct / 100) / files.length) * 100);
          setImageUploadProgress(overall);
        });
        if (uploaded.fileUrl) {
          setUploadedImages((prev) => [...prev, uploaded.fileUrl]);
          setSelectedFeaturedImage((prev) => prev || uploaded.fileUrl);
        }
      }
      setImageUploadProgress(100);
      toast.success("Image(s) uploaded successfully");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload image");
    } finally {
      setIsUploading(false);
      setTimeout(() => setImageUploadProgress(null), 600);
      e.target.value = "";
    }
  };

  const toggleWebsiteImageVisibility = (url: string) => {
    setHiddenWebsiteImages((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url],
    );
  };

  const removeUploadedImage = (indexToRemove: number) => {
    const removedUrl = uploadedImages[indexToRemove];
    const nextUploaded = uploadedImages.filter((_, idx) => idx !== indexToRemove);
    setUploadedImages(nextUploaded);
    if (removedUrl) {
      setHiddenWebsiteImages((prev) => prev.filter((u) => u !== removedUrl));
      if (selectedFeaturedImage === removedUrl) {
        setSelectedFeaturedImage(existingImages[0] || nextUploaded[0] || "");
      }
    }
  };

  const removeExistingImage = (indexToRemove: number) => {
    const removedUrl = existingImages[indexToRemove];
    const nextExisting = existingImages.filter((_, idx) => idx !== indexToRemove);
    setExistingImages(nextExisting);
    if (removedUrl) {
      setHiddenWebsiteImages((prev) => prev.filter((u) => u !== removedUrl));
      if (selectedFeaturedImage === removedUrl) {
        setSelectedFeaturedImage(nextExisting[0] || uploadedImages[0] || "");
      }
    }
  };

  const handleFloorPlanUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setIsUploadingFloorPlan(true);
      setFloorPlanUploadProgress(0);
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const uploaded = await uploadFileWithProgress(file, (pct) => {
          const overall = Math.round(((i + pct / 100) / files.length) * 100);
          setFloorPlanUploadProgress(overall);
        });
        if (uploaded.fileUrl) {
          const currentCount = floorPlans.length + i + 1;
          const floorLabel =
            currentCount === 1
              ? "Ground Floor"
              : currentCount === 2
              ? "1st Floor"
              : currentCount === 3
              ? "2nd Floor"
              : `${currentCount - 1}th Floor`;

          setFloorPlans((prev) => [
            ...prev,
            {
              floorName: floorLabel,
              floorNumber: currentCount,
              planImageUrl: uploaded.fileUrl,
              hotspots: [],
            },
          ]);
        }
      }
      setFloorPlanUploadProgress(100);
      toast.success("Floor map uploaded successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload floor map");
    } finally {
      setIsUploadingFloorPlan(false);
      setTimeout(() => setFloorPlanUploadProgress(null), 600);
      e.target.value = "";
    }
  };

  const handleBrochureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingBrochure(true);
      setBrochureUploadProgress(0);
      const uploaded = await uploadFileWithProgress(file, (pct) => {
        setBrochureUploadProgress(pct);
      });
      setBrochureUrl(uploaded.fileUrl);
      setBrochureMimeType(uploaded.mimeType || file.type || "");
      setBrochureUploadProgress(100);
      toast.success("Brochure uploaded successfully");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload brochure");
    } finally {
      setIsUploadingBrochure(false);
      setTimeout(() => setBrochureUploadProgress(null), 600);
      e.target.value = "";
    }
  };

  const removeFloorPlan = (indexToRemove: number) => {
    setFloorPlans((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const updateFloorPlanItem = (
    index: number,
    field: string,
    value: any
  ) => {
    setFloorPlans((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Fetch owners only on modal open / demand (not duplicated on page load)
  useEffect(() => {
    if (isCreateModalOpen || isEditModalOpen) {
      if (!ownersFetchedRef.current) {
        fetchOwners(1, "", false);
      }
    }
  }, [isCreateModalOpen, isEditModalOpen]);

  const handleFilterChange = (
    newSearch?: string,
    newCat?: string,
    newTrans?: string,
    newStatus?: string,
    startDate?: string | null,
    endDate?: string | null,
    newDeleted?: boolean
  ) => {
    const s = newSearch !== undefined ? newSearch : search;
    const c = newCat !== undefined ? newCat : categoryFilter;
    const t = newTrans !== undefined ? newTrans : transTypeFilter;
    const st = newStatus !== undefined ? newStatus : statusFilter;

    const params = new URLSearchParams(searchParams.toString());
    if (s.trim()) params.set("search", s.trim());
    else params.delete("search");

    if (c && c !== "ALL") params.set("category", c);
    else params.delete("category");

    if (t && t !== "ALL") params.set("transactionType", t);
    else params.delete("transactionType");

    if (st && st !== "ALL") params.set("status", st);
    else params.delete("status");

    if (startDate !== undefined) {
      if (startDate) params.set("startDate", startDate);
      else params.delete("startDate");
    }
    if (endDate !== undefined) {
      if (endDate) params.set("endDate", endDate);
      else params.delete("endDate");
    }

    if (newDeleted !== undefined) {
      if (newDeleted) params.set("deleted", "true");
      else params.delete("deleted");
    }

    params.set("page", "1");

    startTransition(() => {
      router.push(`/properties?${params.toString()}`);
    });
  };

  const handleRestoreProperty = async (p: SsrPropertyItem) => {
    setRestoringId(p._id);
    try {
      const res = await fetch(`/api/properties/${p._id}/restore`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to restore property");
      }
      toast.success("Property restored successfully");
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err.message || "Error restoring property");
    } finally {
      setRestoringId(null);
    }
  };

  const handleOpenDetail = async (p: SsrPropertyItem) => {
    try {
      setLoadingDetail(true);
      setIsDetailModalOpen(true);
      const res = await fetch(`/api/properties/${p._id}`);
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || "Failed to load property details");
      setSelectedProperty(json.data);
    } catch (err: any) {
      toast.error(err.message || "Failed to load details");
      setIsDetailModalOpen(false);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.ownerId || !formData.city.trim()) {
      toast.error("Title, Owner, and City are mandatory");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          aboutUs: formData.aboutUs?.trim() || "",
          propertyCategory: formData.propertyCategory,
          propertyType: formData.propertyType,
          transactionType: formData.transactionType,
          status: formData.status,
          ownerId: formData.ownerId,
          location: {
            address: formData.address,
            city: formData.city,
            googleMapsEmbedUrl: formData.googleMapsEmbedUrl?.trim() || "",
          },
          pricing: {
            pricingMode:
              formData.transactionType === "Sale"
                ? isPlotPropertyType(formData.propertyType)
                  ? "per_sqft"
                  : formData.pricingMode
                : "overall",
            price:
              formData.transactionType === "Sale" &&
              !isPlotPropertyType(formData.propertyType) &&
              formData.pricingMode === "overall"
                ? Number(formData.price)
                : undefined,
            pricePerUnitArea:
              formData.transactionType === "Sale" &&
              (isPlotPropertyType(formData.propertyType) ||
                formData.pricingMode === "per_sqft")
                ? Number(formData.pricePerUnitArea)
                : undefined,
            monthlyRent:
              formData.transactionType !== "Sale"
                ? Number(formData.monthlyRent)
                : undefined,
            priceNote: formData.priceNote?.trim() || "",
          },
          areaDetails: {
            carpetArea: Number(formData.carpetArea),
            ...(isPlotPropertyType(formData.propertyType)
              ? { plotArea: Number(formData.carpetArea) }
              : {}),
            areaUnit: formData.areaUnit,
            areaDescription: formData.areaDescription?.trim() || "",
          },
          ...(hideResidentialSpecs
            ? { amenities: [] }
            : {
                residentialSpecs: {
                  bedrooms: Number(formData.bedrooms),
                  bathrooms: Number(formData.bathrooms),
                  furnishing: formData.furnishing,
                  showFurnishingOnWebsite: formData.showFurnishingOnWebsite,
                  showBedroomsOnWebsite: formData.showBedroomsOnWebsite,
                  showBathroomsOnWebsite: formData.showBathroomsOnWebsite,
                },
                amenities: formData.amenities,
              }),
          media: {
            featuredImage:
              selectedFeaturedImage && uploadedImages.includes(selectedFeaturedImage)
                ? selectedFeaturedImage
                : uploadedImages[0] || "",
            images: uploadedImages,
            hiddenWebsiteImages: hiddenWebsiteImages.filter((u) =>
              uploadedImages.includes(u),
            ),
            floorPlanMaps: floorPlans,
            brochureUrl: brochureUrl || "",
            brochureMimeType: brochureMimeType || "",
            socialMediaUrl: formData.socialMediaUrls[0] || "",
            socialMediaUrls: formData.socialMediaUrls,
          },
          publishing: {
            publishOnWebsite: formData.publishOnWebsite,
          },
        }),
      });

      const json = await res.json();
      if (checkSoftDeletedConflict(res.status, json)) {
        return;
      }
      if (!res.ok) throw new Error(json.error || "Failed to create property");

      toast.success(`Property ${json.data.propertyId} listed successfully`);
      setIsCreateModalOpen(false);
      setUploadedImages([]);
      setSelectedFeaturedImage("");
      setHiddenWebsiteImages([]);
      setFloorPlans([]);
      setBrochureUrl("");
      setBrochureMimeType("");
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to create property");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = async (p: SsrPropertyItem) => {
    activeEditPropertyIdRef.current = p._id;
    setEditingPropertyId(p._id);

    const initialState = extractPropertyFormState(p, furnishingSelectOptions);
    setSelectedOwnerLabel(initialState.selectedOwnerLabel);
    setFormData(initialState.formData);
    setUploadedImages([]);
    setExistingImages(initialState.existingImages);
    setSelectedFeaturedImage(
      p.media?.featuredImage || initialState.existingImages[0] || "",
    );
    setHiddenWebsiteImages(
      Array.isArray(p.media?.hiddenWebsiteImages)
        ? p.media.hiddenWebsiteImages
        : [],
    );
    setFloorPlans(initialState.floorPlans);
    setBrochureUrl(initialState.brochureUrl);
    setBrochureMimeType(initialState.brochureMimeType);
    setIsEditModalOpen(true);

    setIsLoadingEditData(true);
    try {
      const [latestRes, refreshedMasters] = await Promise.all([
        fetch(`/api/properties/${p._id}`, { cache: "no-store" }),
        refreshMasterOptions(),
      ]);

      if (!latestRes.ok) return;
      const json = await latestRes.json();
      if (
        activeEditPropertyIdRef.current !== p._id ||
        !json?.data
      ) {
        return;
      }

      const activeFurnishingOpts = refreshedMasters
        .filter((o) => o.category === "furnishing_options" && o.isActive)
        .map((o) => ({ value: o.label, label: o.label }));
      const resolvedFurnishingOpts =
        activeFurnishingOpts.length > 0
          ? activeFurnishingOpts
          : furnishingSelectOptions;

      const freshState = extractPropertyFormState(
        json.data,
        resolvedFurnishingOpts,
      );
      freshState.formData.propertyType = resolveMatchingSelectValue(
        freshState.formData.propertyType,
        propertyTypeSelectOptions,
        freshState.formData.propertyType,
      );
      freshState.formData.transactionType = resolveMatchingSelectValue(
        freshState.formData.transactionType,
        transactionTypeSelectOptions,
        freshState.formData.transactionType,
      );
      freshState.formData.status = resolveMatchingSelectValue(
        freshState.formData.status,
        propertyStatusSelectOptions,
        freshState.formData.status,
      );

      setSelectedOwnerLabel(freshState.selectedOwnerLabel);
      setFormData(freshState.formData);
      if (json.data?.media?.featuredImage) {
        setSelectedFeaturedImage(json.data.media.featuredImage);
      }
      if (Array.isArray(json.data?.media?.hiddenWebsiteImages)) {
        setHiddenWebsiteImages(json.data.media.hiddenWebsiteImages);
      }
      setExistingImages(freshState.existingImages);
      setFloorPlans(freshState.floorPlans);
      setBrochureUrl(freshState.brochureUrl);
      setBrochureMimeType(freshState.brochureMimeType);
    } catch (err) {
      console.error("Failed to fetch latest property for edit:", err);
    } finally {
      if (activeEditPropertyIdRef.current === p._id) {
        setIsLoadingEditData(false);
      }
    }
  };

  const handleUpdateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPropertyId) return;

    try {
      setIsSubmitting(true);
      const allImages = [...existingImages, ...uploadedImages];
      const res = await fetch(`/api/properties/${editingPropertyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          aboutUs: formData.aboutUs?.trim() || "",
          propertyCategory: formData.propertyCategory,
          propertyType: formData.propertyType,
          transactionType: formData.transactionType,
          status: formData.status,
          ownerId: formData.ownerId,
          location: {
            address: formData.address,
            city: formData.city,
            googleMapsEmbedUrl: formData.googleMapsEmbedUrl?.trim() || "",
          },
          pricing: {
            pricingMode:
              formData.transactionType === "Sale"
                ? isPlotPropertyType(formData.propertyType)
                  ? "per_sqft"
                  : formData.pricingMode
                : "overall",
            price:
              formData.transactionType === "Sale" &&
              !isPlotPropertyType(formData.propertyType) &&
              formData.pricingMode === "overall"
                ? Number(formData.price)
                : undefined,
            pricePerUnitArea:
              formData.transactionType === "Sale" &&
              (isPlotPropertyType(formData.propertyType) ||
                formData.pricingMode === "per_sqft")
                ? Number(formData.pricePerUnitArea)
                : undefined,
            monthlyRent:
              formData.transactionType !== "Sale"
                ? Number(formData.monthlyRent)
                : undefined,
            priceNote: formData.priceNote?.trim() || "",
          },
          areaDetails: {
            carpetArea: Number(formData.carpetArea),
            ...(isPlotPropertyType(formData.propertyType)
              ? { plotArea: Number(formData.carpetArea) }
              : {}),
            areaUnit: formData.areaUnit,
            areaDescription: formData.areaDescription?.trim() || "",
          },
          ...(hideResidentialSpecs
            ? { amenities: [] }
            : {
                residentialSpecs: {
                  bedrooms: Number(formData.bedrooms),
                  bathrooms: Number(formData.bathrooms),
                  furnishing: formData.furnishing,
                  showFurnishingOnWebsite: formData.showFurnishingOnWebsite,
                  showBedroomsOnWebsite: formData.showBedroomsOnWebsite,
                  showBathroomsOnWebsite: formData.showBathroomsOnWebsite,
                },
                amenities: formData.amenities,
              }),
          media: {
            featuredImage:
              selectedFeaturedImage && allImages.includes(selectedFeaturedImage)
                ? selectedFeaturedImage
                : allImages[0] || "",
            images: allImages,
            hiddenWebsiteImages: hiddenWebsiteImages.filter((u) =>
              allImages.includes(u),
            ),
            floorPlanMaps: floorPlans,
            brochureUrl: brochureUrl || "",
            brochureMimeType: brochureMimeType || "",
            socialMediaUrl: formData.socialMediaUrls[0] || "",
            socialMediaUrls: formData.socialMediaUrls,
          },
          publishing: {
            publishOnWebsite: formData.publishOnWebsite,
          },
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update property");

      toast.success("Property updated successfully");
      activeEditPropertyIdRef.current = null;
      setIsEditModalOpen(false);
      setEditingPropertyId(null);
      setUploadedImages([]);
      setExistingImages([]);
      setSelectedFeaturedImage("");
      setHiddenWebsiteImages([]);
      setFloorPlans([]);
      setBrochureUrl("");
      setBrochureMimeType("");
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to update property");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProperty = async (p: SsrPropertyItem) => {
    if (
      !confirm(`Are you sure you want to delete ${p.title} (${p.propertyId})?`)
    )
      return;

    try {
      const res = await fetch(`/api/properties/${p._id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete property");

      toast.success("Property removed from inventory");
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to delete property");
    }
  };

  const handleTogglePublish = async (p: SsrPropertyItem) => {
    const nextState = !p.publishing?.publishOnWebsite;
    setTogglingPublishPropertyId(p._id);
    try {
      const res = await fetch(`/api/properties/${p._id}/publish`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publishOnWebsite: nextState,
        }),
      });

      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || "Failed to update publishing state");

      toast.success(
        json.data.message ||
          (nextState ? "Published to website!" : "Taken offline"),
      );
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err.message || "Publishing toggle failed");
    } finally {
      setTogglingPublishPropertyId(null);
    }
  };

  const handleExportReport = async (format: ExportReportFormat) => {
    if (exportingFormat) return;
    setExportingFormat(format);
    try {
      const exportRows: ExportableProperty[] =
        pagination.total <= initialProperties.length &&
        initialProperties.length > 0
          ? initialProperties
          : await fetchAllPaginatedExportItems<ExportableProperty>(
              async (pageNum, pageLimit) => {
                const params = new URLSearchParams(searchParams.toString());
                params.set("page", String(pageNum));
                params.set("limit", String(pageLimit));
                const res = await fetch(`/api/properties?${params.toString()}`);
                const json = await res.json();
                if (!res.ok || !json.success) {
                  throw new Error(
                    json.error || "Failed to load properties for export",
                  );
                }
                const meta = json.meta || json.pagination || {};
                return {
                  items: json.data || [],
                  totalPages: meta.totalPages || 1,
                };
              },
            );

      if (exportRows.length === 0) {
        toast.error("No properties match the current filters to export");
        return;
      }

      const activeFilters = [
        categoryFilter !== "ALL" ? `Category: ${categoryFilter}` : "",
        transTypeFilter !== "ALL" ? `Transaction: ${transTypeFilter}` : "",
        statusFilter !== "ALL" ? `Status: ${statusFilter}` : "",
        search.trim() ? `Search: "${search.trim()}"` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      exportPropertiesReport(format, exportRows, {
        generatedBy: currentUser?.name || "System",
        filterSummary: activeFilters || "All Properties",
      });

      const label =
        format === "csv" ? "CSV" : format === "excel" ? "Excel" : "PDF";
      toast.success(
        `Exported ${exportRows.length} propert(ies) to ${label} successfully!`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to export properties",
      );
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <Building2 className="size-6 text-blue-600" />
            Properties Inventory
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Residential, commercial, plot, and pre-leased investment listings
            with automated unpublish rules.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <TrashToggleButton
            showTrash={showTrash}
            onToggle={() =>
              handleFilterChange(
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                !showTrash
              )
            }
            className="h-9 px-3 text-xs"
          />

          {canExportProperty && (
            <ExportReportMenu
              onExport={handleExportReport}
              exportingFormat={exportingFormat}
              disabled={isPending}
            />
          )}

          {canCreateProperty && !showTrash && (
            <button
              type="button"
              onClick={() => {
                activeEditPropertyIdRef.current = null;
                setEditingPropertyId(null);
                setSelectedOwnerLabel("");
                setFormData(DEFAULT_PROPERTY_FORM_DATA);
                setUploadedImages([]);
                setExistingImages([]);
                setFloorPlans([]);
                refreshMasterOptions();
                setIsCreateModalOpen(true);
              }}
              className="inline-flex h-9 items-center gap-2 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition cursor-pointer"
            >
              <Plus className="size-4" />
              Add Property Listing
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 w-full lg:max-w-md">
          <Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, property ID, city, address, or type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleFilterChange(search);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="w-full sm:w-auto min-w-[200px]">
            <DateRangeFilter
              placeholder="Filter by listing date..."
              className="w-full"
              defaultStartDate={searchParams.get("startDate")}
              defaultEndDate={searchParams.get("endDate")}
              onDateRangeChange={(start, end, startStr, endStr) => {
                const s = startStr || (start && !isNaN(start.getTime()) ? start.toISOString() : null);
                const e = endStr || (end && !isNaN(end.getTime()) ? end.toISOString() : null);
                handleFilterChange(undefined, undefined, undefined, undefined, s, e);
              }}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              handleFilterChange(undefined, e.target.value);
            }}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Categories</option>
            <option value="Residential">Residential</option>
            <option value="Commercial">Commercial</option>
            <option value="Land">Land / Plots</option>
            <option value="Special Investment">Special Investment</option>
          </select>

          <select
            value={transTypeFilter}
            onChange={(e) => {
              setTransTypeFilter(e.target.value);
              handleFilterChange(undefined, undefined, e.target.value);
            }}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Transactions</option>
            <option value="Sale">For Sale</option>
            <option value="Rent">For Rent</option>
            <option value="Lease">For Lease</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              handleFilterChange(
                undefined,
                undefined,
                undefined,
                e.target.value,
              );
            }}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Hold">Hold</option>
            <option value="Booked">Booked</option>
            <option value="Sold">Sold</option>
            <option value="Rented">Rented</option>
            <option value="Leased">Leased</option>
          </select>

          <button
            type="button"
            onClick={() =>
              handleFilterChange(
                search,
                categoryFilter,
                transTypeFilter,
                statusFilter,
              )
            }
            className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
          >
            Filter
          </button>
        </div>
      </div>

      {/* Properties Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 tracking-wider">
              <TableHead className="w-14 shrink-0">Photo</TableHead>
              <TableHead className="whitespace-nowrap">Property ID</TableHead>
              <TableHead className="min-w-[200px]">Property Details</TableHead>
              <TableHead className="whitespace-nowrap">
                Owner (Mandatory)
              </TableHead>
              <TableHead className="whitespace-nowrap">
                Category / Type
              </TableHead>
              <TableHead className="whitespace-nowrap">
                Pricing / Rent
              </TableHead>
              <TableHead className="min-w-[150px]">
                Price Note
              </TableHead>
              <TableHead className="min-w-[160px]">
                About Us
              </TableHead>
              <TableHead className="min-w-[170px]">
                Specs (Website)
              </TableHead>
              <TableHead className="text-center whitespace-nowrap">
                Status
              </TableHead>
              <TableHead className="text-center whitespace-nowrap">
                Website Live
              </TableHead>
              <TableHead className="whitespace-nowrap">Created Date</TableHead>
              <TableHead className="text-right whitespace-nowrap">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {initialProperties.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={13}
                  className="h-32 text-center text-xs text-slate-400"
                >
                  No properties found in inventory.
                </TableCell>
              </TableRow>
            ) : (
              initialProperties.map((p) => {
                const allImages = [
                  ...(p.media?.featuredImage ? [p.media.featuredImage] : []),
                  ...(Array.isArray(p.media?.images) ? p.media.images : []),
                ].filter((img, idx, arr) => arr.indexOf(img) === idx);
                const displayImage = allImages[0];

                return (
                  <TableRow
                    key={p._id}
                    className="hover:bg-slate-50/80 transition text-xs"
                  >
                    <TableCell className="w-14">
                      {displayImage ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewMedia({
                              title: p.title,
                              propertyId: p.propertyId,
                              images: allImages,
                              currentIndex: 0,
                            })
                          }
                          className="relative group block w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer hover:ring-2 hover:ring-blue-500 hover:ring-offset-1 transition"
                          title="Click to view full image gallery"
                        >
                          <img
                            src={displayImage}
                            alt={p.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition duration-200"
                          />
                          {allImages.length > 1 && (
                            <span className="absolute bottom-0 right-0 bg-slate-900/80 text-white text-[9px] px-1 font-semibold rounded-tl">
                              +{allImages.length - 1}
                            </span>
                          )}
                        </button>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                          <Building2 className="size-5" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-blue-600 whitespace-nowrap">
                      {p.propertyId}
                    </TableCell>
                    <TableCell className="min-w-[200px]">
                      <div className="font-semibold text-slate-900 leading-snug">
                        {p.title}
                      </div>
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-slate-500 mt-1 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                          <MapPin className="size-3 text-slate-400 shrink-0" />
                          {p.location?.city}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="font-medium text-slate-600">
                          {p.areaDetails?.carpetArea ||
                            p.areaDetails?.builtUpArea ||
                            0}{" "}
                          {p.areaDetails?.areaUnit}
                        </span>
                      </div>
                      {p.areaDetails?.areaDescription && (
                        <div className="mt-1">
                          <p
                            className={`text-[11px] text-slate-500 whitespace-pre-wrap break-words ${
                              expandedTextCells[`${p._id}:areaDesc`] ? "" : "line-clamp-2"
                            }`}
                            title={p.areaDetails.areaDescription}
                          >
                            {p.areaDetails.areaDescription}
                          </p>
                          {p.areaDetails.areaDescription.length > 45 && (
                            <button
                              type="button"
                              onClick={() => toggleTextCell(`${p._id}:areaDesc`)}
                              className="mt-0.5 text-[10px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                            >
                              {expandedTextCells[`${p._id}:areaDesc`] ? "Show less" : "See more"}
                            </button>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium text-slate-800">
                        {p.owner?.name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {p.owner?.mobile}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium text-slate-800">
                        {p.propertyCategory}
                      </div>
                      <div className="text-[10px] text-slate-500 capitalize">
                        {p.propertyType?.replace(/_/g, " ")} (
                        {p.transactionType})
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {p.pricing?.price ? (
                        <div className="font-bold text-slate-900">
                          ₹{p.pricing.price.toLocaleString("en-IN")}
                        </div>
                      ) : p.pricing?.monthlyRent ? (
                        <div className="font-bold text-emerald-600">
                          ₹{p.pricing.monthlyRent.toLocaleString("en-IN")}/mo
                        </div>
                      ) : (
                        "Negotiable"
                      )}
                      {p.investmentSpecs?.grossYieldPercent ? (
                        <div className="text-[10px] font-bold text-purple-600">
                          {p.investmentSpecs.grossYieldPercent}% Gross Yield
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="min-w-[150px] max-w-[200px]">
                      {p.pricing?.priceNote ? (
                        <div>
                          <p
                            className={`text-[11px] text-slate-600 whitespace-pre-wrap break-words ${
                              expandedTextCells[`${p._id}:note`] ? "" : "line-clamp-2"
                            }`}
                            title={p.pricing.priceNote}
                          >
                            {p.pricing.priceNote}
                          </p>
                          {p.pricing.priceNote.length > 45 && (
                            <button
                              type="button"
                              onClick={() => toggleTextCell(`${p._id}:note`)}
                              className="mt-0.5 text-[10px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                            >
                              {expandedTextCells[`${p._id}:note`] ? "Show less" : "See more"}
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-300">—</span>
                      )}
                    </TableCell>
                    <TableCell className="min-w-[160px] max-w-[220px]">
                      {p.aboutUs ? (
                        <div>
                          <p
                            className={`text-[11px] text-slate-600 whitespace-pre-wrap break-words ${
                              expandedTextCells[`${p._id}:about`] ? "" : "line-clamp-2"
                            }`}
                            title={p.aboutUs}
                          >
                            {p.aboutUs}
                          </p>
                          {p.aboutUs.length > 45 && (
                            <button
                              type="button"
                              onClick={() => toggleTextCell(`${p._id}:about`)}
                              className="mt-0.5 text-[10px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                            >
                              {expandedTextCells[`${p._id}:about`] ? "Show less" : "See more"}
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-300">—</span>
                      )}
                    </TableCell>
                    <TableCell className="min-w-[170px]">
                      {shouldHideResidentialSpecsSection(p.propertyType) ? (
                        <span className="text-[11px] text-slate-300">—</span>
                      ) : (
                        <div className="space-y-1 text-[10px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-600 truncate">
                              {p.furnishing || "Unfurnished"}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded font-semibold ${
                                p.showFurnishingOnWebsite !== false
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {p.showFurnishingOnWebsite !== false ? "Show" : "Hide"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-600">
                              {p.bedrooms || 0} BHK
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded font-semibold ${
                                p.showBedroomsOnWebsite !== false
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {p.showBedroomsOnWebsite !== false ? "Show" : "Hide"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-600">
                              {p.bathrooms || 0} Baths
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded font-semibold ${
                                p.showBathroomsOnWebsite !== false
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {p.showBathroomsOnWebsite !== false ? "Show" : "Hide"}
                            </span>
                          </div>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-center whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          p.status === "Available"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : p.status === "Sold"
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : p.status === "Rented" || p.status === "Leased"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {p.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        {canPublishProperty ? (
                          <button
                            type="button"
                            disabled={togglingPublishPropertyId === p._id}
                            onClick={() => handleTogglePublish(p)}
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                              p.publishing?.publishOnWebsite
                                ? "text-emerald-700 bg-emerald-50 border-emerald-300 hover:bg-emerald-100"
                                : "text-slate-500 bg-slate-50 border-slate-200 hover:bg-slate-100"
                            }`}
                            title={
                              p.publishing?.publishOnWebsite
                                ? "Click to take offline"
                                : "Click to publish on website"
                            }
                          >
                            {togglingPublishPropertyId === p._id ? (
                              <Loader2 className="size-3 animate-spin text-current" />
                            ) : (
                              <Globe
                                className={`size-3 ${p.publishing?.publishOnWebsite ? "text-emerald-600" : "text-slate-400"}`}
                              />
                            )}
                            {togglingPublishPropertyId === p._id
                              ? "Updating..."
                              : p.publishing?.publishOnWebsite
                                ? "Live (Publish)"
                                : "Offline"}
                          </button>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                              p.publishing?.publishOnWebsite
                                ? "text-emerald-700 bg-emerald-50 border-emerald-300"
                                : "text-slate-500 bg-slate-50 border-slate-200"
                            }`}
                          >
                            <Globe
                              className={`size-3 ${p.publishing?.publishOnWebsite ? "text-emerald-600" : "text-slate-400"}`}
                            />
                            {p.publishing?.publishOnWebsite ? "Live (Publish)" : "Offline"}
                          </span>
                        )}

                        {p.publishing?.publishOnWebsite && (
                          <a
                            href={`/portal-properties/${p.publishing.slug || p.propertyId.toLowerCase()}${
                              p.agencySlug || currentUser?.agencySlug || currentUser?.username
                                ? `?agency=${p.agencySlug || currentUser?.agencySlug || currentUser?.username}`
                                : p.adminId
                                  ? `?adminId=${p.adminId}`
                                  : currentUser?._id
                                    ? `?adminId=${currentUser._id}`
                                    : ""
                            }`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition"
                            title="Open live customer view on agency website portal"
                          >
                            <ExternalLink className="size-3.5" />
                          </a>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {p.createdAt ? (
                        <div className="flex flex-col">
                          <span
                            className="font-medium text-slate-800"
                            suppressHydrationWarning
                          >
                            {new Date(p.createdAt).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                          <span
                            className="text-[10px] text-slate-400"
                            suppressHydrationWarning
                          >
                            {new Date(p.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {showTrash ? (
                          (canCreateProperty || canDeleteProperty) ? (
                            <button
                              type="button"
                              onClick={() => handleRestoreProperty(p)}
                              disabled={restoringId === p._id}
                              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 transition cursor-pointer"
                              title="Restore deleted property"
                            >
                              <RotateCcw className="size-3.5" />
                              <span>{restoringId === p._id ? "Restoring…" : "Restore"}</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )
                        ) : (
                        <>
                        {canEditProperty && (
                          <button
                            type="button"
                            onClick={() => handleOpenStatusModal(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition cursor-pointer"
                            title="Change Property Status & Allocate Client"
                          >
                            <FolderLock className="size-3.5 text-emerald-600" />
                            <span>Status / Allocate</span>
                          </button>
                        )}
                        {p.media?.brochureUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setBrochurePreviewModal({
                                title: p.title,
                                url: p.media!.brochureUrl!,
                                mimeType: p.media?.brochureMimeType,
                              })
                            }
                            className="p-1 text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded transition cursor-pointer"
                            title="View Property Brochure (Image / PDF)"
                          >
                            <FileText className="size-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(p)}
                          className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition cursor-pointer"
                          title="View Property Full Specs"
                        >
                          <Eye className="size-4" />
                        </button>
                        {canEditProperty && (
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition cursor-pointer"
                            title="Edit Property Specs & Price"
                          >
                            <Edit className="size-4" />
                          </button>
                        )}
                        {canDeleteProperty && (
                          <button
                            type="button"
                            onClick={() => handleDeleteProperty(p)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer"
                            title="Delete Property"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        )}
                        </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        {/* Pagination Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200 px-6 py-3.5 bg-slate-50/50">
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <div>
              Showing <span className="font-semibold text-slate-800">{initialProperties.length}</span> of{" "}
              <span className="font-semibold text-slate-800">{pagination.total}</span> total properties
            </div>

            {/* Rows Per Page Limit Selector */}
            <div className="flex items-center gap-1.5 pl-3 border-l border-slate-200">
              <span className="text-slate-600">Rows per page:</span>
              <select
                value={pagination.limit}
                onChange={(e) => {
                  const newLimit = e.target.value;
                  const params = new URLSearchParams(searchParams.toString());
                  params.set("limit", newLimit);
                  params.set("page", "1");
                  startTransition(() => {
                    router.push(`/properties?${params.toString()}`);
                  });
                }}
                className="px-2 py-1 bg-white border border-slate-300 rounded-md text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-2xs"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString());
                params.set("page", String(Math.max(1, pagination.page - 1)));
                startTransition(() => {
                  router.push(`/properties?${params.toString()}`);
                });
              }}
              disabled={pagination.page <= 1 || isPending}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <span className="text-xs font-semibold text-slate-700 px-2">
              Page {pagination.page} of {pagination.totalPages || 1}
            </span>
            <button
              type="button"
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString());
                params.set("page", String(Math.min(pagination.totalPages, pagination.page + 1)));
                startTransition(() => {
                  router.push(`/properties?${params.toString()}`);
                });
              }}
              disabled={pagination.page >= pagination.totalPages || isPending}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Property Full Specs Modal */}
      {isDetailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700">
                  <Building2 className="size-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-slate-900">
                      {selectedProperty?.title}
                    </h3>
                    <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                      {selectedProperty?.propertyId}
                    </span>
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        selectedProperty?.status === "Available"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : selectedProperty?.status === "Sold"
                            ? "bg-purple-900 text-white"
                            : selectedProperty?.status === "Booked"
                              ? "bg-[#dcf836] text-slate-950 font-bold"
                              : selectedProperty?.status === "Hold"
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {selectedProperty?.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Category: {selectedProperty?.propertyCategory} • Type:{" "}
                    {selectedProperty?.propertyType} • Transaction:{" "}
                    {selectedProperty?.transactionType}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700">
              {loadingDetail ? (
                <div className="text-center py-16 text-slate-400">
                  Loading full property specifications...
                </div>
              ) : selectedProperty ? (
                <>
                  {/* CLIENT BUY / BOOK / HOLD TRACK RECORD CARD */}
                  {selectedProperty.booking ? (
                    <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-3">
                      <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                        <div className="flex items-center gap-2">
                          <UserCheck className="size-4 text-indigo-600" />
                          <span className="font-bold text-slate-900 text-xs">
                            Buyer / Client Allotment & Track Record
                          </span>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-indigo-700">
                          {selectedProperty.booking.bookingNumber}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-2.5 bg-white rounded-lg border border-indigo-100">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Client Name
                          </span>
                          <span className="font-bold text-slate-900 text-xs">
                            {selectedProperty.booking.clientId?.clientName || "—"}
                          </span>
                          <span className="block text-[11px] text-slate-500 font-mono">
                            {selectedProperty.booking.clientId?.phone}
                          </span>
                          {selectedProperty.booking.clientId?._id && (
                            <a
                              href={`/client-information/${selectedProperty.booking.clientId._id}`}
                              className="text-blue-600 hover:underline text-[10px] font-semibold mt-1 inline-block"
                            >
                              Open Client CRM Profile &rarr;
                            </a>
                          )}
                        </div>

                        <div className="p-2.5 bg-white rounded-lg border border-indigo-100 font-mono">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block font-sans">
                            Deal Value & Balance
                          </span>
                          <div className="text-slate-900 font-bold text-xs">
                            Agreement: ₹{Number(selectedProperty.booking.agreementValue || 0).toLocaleString("en-IN")}
                          </div>
                          <div className="text-emerald-700 font-semibold text-[11px]">
                            Paid: ₹{Number(selectedProperty.booking.totalPaid || 0).toLocaleString("en-IN")}
                          </div>
                          <div className="text-rose-600 font-semibold text-[11px]">
                            Pending: ₹{Number(selectedProperty.booking.balanceAmount || 0).toLocaleString("en-IN")}
                          </div>
                        </div>

                        <div className="p-2.5 bg-white rounded-lg border border-indigo-100">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Allotment Stage & Locker
                          </span>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold mt-0.5 ${
                              selectedProperty.booking.bookingStatus === "Sold"
                                ? "bg-slate-900 text-white"
                                : selectedProperty.booking.bookingStatus === "Booked"
                                  ? "bg-[#dcf836] text-slate-950 font-bold"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {selectedProperty.booking.bookingStatus}
                          </span>
                          <div className="text-[11px] text-slate-600 mt-1 flex items-center gap-1 font-medium">
                            <FolderLock className="size-3 text-slate-400" />
                            <span>{selectedProperty.booking.documents?.length || 0} Locker Files</span>
                          </div>
                          <a
                            href="/bookings"
                            className="text-indigo-600 hover:underline text-[10px] font-semibold inline-block mt-0.5"
                          >
                            Open in Client Track Record &rarr;
                          </a>
                        </div>
                      </div>

                      {/* Bank Loan summary if active */}
                      {selectedProperty.booking.loanDetails?.isLoanRequired && (
                        <div className="p-2.5 bg-white rounded-lg border border-indigo-100 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-slate-800">
                              Bank Financing: {selectedProperty.booking.loanDetails.bankName || "Bank Loan"}
                            </span>
                            <span className="text-slate-500 block text-[11px]">
                              Status: {selectedProperty.booking.loanDetails.loanStatus || "In Process"} • A/C: {selectedProperty.booking.loanDetails.loanAccountNumber || "—"}
                            </span>
                          </div>
                          <div className="text-right font-mono">
                            <span className="text-slate-500 block text-[10px]">Sanctioned</span>
                            <span className="font-bold text-slate-900">
                              ₹{Number(selectedProperty.booking.loanDetails.sanctionedAmount || 0).toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-emerald-600" />
                        <div>
                          <span className="font-bold text-emerald-900">
                            Status: Available for Sale / Rent
                          </span>
                          <p className="text-[11px] text-emerald-700">
                            No buyer or tenant currently holding or booked on this property.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsDetailModalOpen(false);
                          handleOpenStatusModal(selectedProperty);
                        }}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition cursor-pointer shadow-2xs"
                      >
                        Allocate to Client &rarr;
                      </button>
                    </div>
                  )}

                  {/* Pricing & Valuation Card */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                    <div>
                      <span className="font-semibold text-slate-400 block text-[10px] uppercase">
                        Asking Price / Rent
                      </span>
                      <div className="font-bold text-slate-900 text-sm mt-0.5 font-mono">
                        {selectedProperty.pricing?.price
                          ? `₹${Number(selectedProperty.pricing.price).toLocaleString("en-IN")}`
                          : selectedProperty.pricing?.monthlyRent
                            ? `₹${Number(selectedProperty.pricing.monthlyRent).toLocaleString("en-IN")}/mo`
                            : "Negotiable"}
                      </div>
                    </div>

                    <div>
                      <span className="font-semibold text-slate-400 block text-[10px] uppercase">
                        Carpet / Area
                      </span>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">
                        {selectedProperty.areaDetails?.carpetArea ||
                          selectedProperty.areaDetails?.builtUpArea ||
                          0}{" "}
                        {selectedProperty.areaDetails?.areaUnit}
                      </div>
                    </div>

                    <div>
                      <span className="font-semibold text-slate-400 block text-[10px] uppercase">
                        Rate per Unit Area
                      </span>
                      <div className="font-bold text-slate-900 text-sm mt-0.5 font-mono">
                        {selectedProperty.pricing?.pricePerUnitArea
                          ? `₹${Number(selectedProperty.pricing.pricePerUnitArea).toLocaleString("en-IN")}/${selectedProperty.areaDetails?.areaUnit || "sq ft"}`
                          : "—"}
                      </div>
                    </div>

                    <div>
                      <span className="font-semibold text-slate-400 block text-[10px] uppercase">
                        Negotiable
                      </span>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">
                        {selectedProperty.pricing?.isNegotiable ? "Yes (Flexible)" : "Fixed Price"}
                      </div>
                    </div>
                  </div>

                  {/* Owner & Location Grid */}
                  <div className="grid grid-cols-2 gap-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                    <div>
                      <span className="font-semibold text-slate-500">
                        Owner Details:
                      </span>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">
                        {selectedProperty.ownerId?.name || "—"}
                      </div>
                      <div className="text-slate-500 font-mono">
                        {selectedProperty.ownerId?.mobile}
                      </div>
                      {selectedProperty.ownerId?.email && (
                        <div className="text-slate-400 text-[11px]">
                          {selectedProperty.ownerId.email}
                        </div>
                      )}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">
                        Location:
                      </span>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">
                        {selectedProperty.location?.city}
                      </div>
                      <div className="text-slate-500">
                        {selectedProperty.location?.address}
                      </div>
                      {selectedProperty.location?.landmark && (
                        <div className="text-slate-400 text-[11px]">
                          Landmark: {selectedProperty.location.landmark}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Project / Unit Interlink (if linked to a project) */}
                  {selectedProperty.projectId && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-400 uppercase text-[10px] font-bold block">
                          Linked Real Estate Project
                        </span>
                        <span className="font-bold text-slate-900 text-sm">
                          {selectedProperty.projectId.name}
                        </span>
                        <span className="text-slate-500 block text-[11px]">
                          Developer: {selectedProperty.projectId.developerName || "—"} • RERA: {selectedProperty.projectId.reraNumber || "—"}
                        </span>
                      </div>
                      {selectedProperty.unitId && (
                        <div className="text-right">
                          <span className="text-slate-400 uppercase text-[10px] font-bold block">
                            Unit Details
                          </span>
                          <span className="font-mono font-bold text-slate-900">
                            {selectedProperty.unitId.towerName} • {selectedProperty.unitId.unitNumber}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Pre-Leased Commercial Investment Metrics */}
                  {selectedProperty.investmentSpecs?.grossYieldPercent ? (
                    <div className="p-3.5 bg-purple-50 rounded-xl border border-purple-200">
                      <div className="font-bold text-purple-900 text-sm flex items-center gap-1.5">
                        <TrendingUp className="size-4" />
                        Pre-Leased Commercial Investment Metrics
                      </div>
                      <div className="grid grid-cols-3 gap-3 mt-2 text-xs">
                        <div>
                          <div className="text-slate-500">Monthly Rent:</div>
                          <div className="font-bold text-slate-900">
                            ₹
                            {selectedProperty.investmentSpecs.currentMonthlyRent?.toLocaleString(
                              "en-IN",
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">
                            Expected Annual Rent:
                          </div>
                          <div className="font-bold text-slate-900">
                            ₹
                            {selectedProperty.investmentSpecs.expectedAnnualRent?.toLocaleString(
                              "en-IN",
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">
                            Calculated ROI / Yield:
                          </div>
                          <div className="font-bold text-purple-700">
                            {selectedProperty.investmentSpecs.grossYieldPercent}
                            %
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* Amenities Tags */}
                  {!shouldHideResidentialSpecsSection(selectedProperty.propertyType) &&
                    selectedProperty.amenities &&
                    selectedProperty.amenities.length > 0 && (
                    <div className="p-3.5 border border-slate-200 rounded-xl bg-white space-y-1.5">
                      <span className="font-bold text-slate-800 text-xs block">
                        Features & Amenities:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedProperty.amenities.map((am: string, idx: number) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                          >
                            ✓ {am}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Description Notes */}
                  {selectedProperty.description && (
                    <div className="p-3.5 border border-slate-200 rounded-xl bg-slate-50 space-y-1">
                      <span className="font-bold text-slate-800 text-xs block">
                        Property Description & Highlights:
                      </span>
                      <p className="text-slate-600 text-xs leading-relaxed whitespace-pre-line">
                        {selectedProperty.description}
                      </p>
                    </div>
                  )}

                  {/* Website CMS Publishing Status */}
                  <div className="flex items-center justify-between p-3.5 border border-slate-200 rounded-xl bg-slate-50">
                    <div>
                      <span className="font-semibold text-slate-800">
                        Website CMS Publishing:
                      </span>
                      <p className="text-[11px] text-slate-500">
                        {selectedProperty.publishing?.publishOnWebsite
                          ? "This listing is live on company portal for customers."
                          : "This listing is offline and hidden from customers."}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedProperty.publishing?.publishOnWebsite && (
                        <a
                          href={`/portal-properties/${selectedProperty.publishing.seo?.slug || selectedProperty.propertyId.toLowerCase()}${
                            currentUser?.agencySlug || currentUser?.username
                              ? `?agency=${currentUser?.agencySlug || currentUser?.username}`
                              : selectedProperty.adminId
                                ? `?adminId=${selectedProperty.adminId}`
                                : currentUser?._id
                                  ? `?adminId=${currentUser._id}`
                                  : ""
                          }`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 flex items-center gap-1 transition"
                        >
                          <ExternalLink className="size-3.5" />
                          View on Website
                        </a>
                      )}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Add Property Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
              <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Plus className="size-4 text-blue-600" />
                Add New Property to Inventory
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleCreateProperty}
              className="p-5 overflow-y-auto space-y-3.5"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Property Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Spacious 3BHK Apartment with Balcony"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Property Images (Upload)
                    </label>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        Total Images: {uploadedImages.length}
                      </span>
                      {uploadedImages.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Website: {uploadedImages.filter((u) => !hiddenWebsiteImages.includes(u)).length}
                        </span>
                      )}
                    </div>
                  </div>
                  <input
                    type="file"
                    multiple
                    accept="image/*,.jpg,.jpeg,.png,.webp,.svg,.gif,.avif,.bmp,.tiff,.heic"
                    onChange={handleImageUpload}
                    disabled={isUploading}
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                  {imageUploadProgress !== null && (
                    <div className="mt-1.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-blue-700">
                        <span>Uploading image(s)...</span>
                        <span>{imageUploadProgress}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 transition-all duration-150"
                          style={{ width: `${imageUploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {/* Uploaded Images List in Create Modal */}
                  {uploadedImages.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-2">
                      {uploadedImages.map((imgUrl, idx) => {
                        const showOnWebsite = !hiddenWebsiteImages.includes(imgUrl);
                        const isCover =
                          (selectedFeaturedImage || uploadedImages[0]) === imgUrl;
                        return (
                          <div
                            key={`new-${idx}`}
                            className={`rounded-xl border bg-white overflow-hidden shadow-2xs flex flex-col ${
                              isCover ? "border-amber-500 ring-1 ring-amber-400" : "border-slate-200"
                            }`}
                          >
                            <div className="relative h-24 bg-slate-100 group">
                              <img
                                src={imgUrl}
                                alt={`Upload ${idx + 1}`}
                                className="size-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 24 24' fill='none' stroke='%233b82f6' stroke-width='1.5'%3E%3Crect width='18' height='18' x='3' y='3' rx='2' ry='2'/%3E%3Ccircle cx='9' cy='9' r='2'/%3E%3Cpath d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'/%3E%3C/svg%3E";
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => setSelectedFeaturedImage(imgUrl)}
                                className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold transition cursor-pointer ${
                                  isCover
                                    ? "bg-amber-500 text-white shadow-xs"
                                    : "bg-black/65 text-white hover:bg-amber-500"
                                }`}
                                title="Set as Cover Image"
                              >
                                {isCover ? "★ Cover" : "Set Cover"}
                              </button>
                              <div className="absolute top-1 right-1 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewMedia({
                                      title: formData.title || "Property Photo Preview",
                                      propertyId: "NEW",
                                      images: uploadedImages,
                                      currentIndex: idx,
                                    })
                                  }
                                  className="p-1 rounded-md bg-slate-900/75 text-white hover:bg-blue-600 transition cursor-pointer"
                                  title="Preview Image"
                                >
                                  <Eye className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeUploadedImage(idx)}
                                  className="p-1 rounded-md bg-red-600/85 text-white hover:bg-red-700 transition text-[11px] leading-none font-bold cursor-pointer"
                                  title="Remove Image"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                            <label className="px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 bg-slate-50 border-t border-slate-200 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={showOnWebsite}
                                onChange={() => toggleWebsiteImageVisibility(imgUrl)}
                                className="size-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                              />
                              <span className="truncate">Show on Website</span>
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Brochure Upload Section (Add Modal) */}
              <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-amber-600" />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        Property Brochure (Images &amp; PDF)
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Available for client download after website inquiry
                      </span>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 cursor-pointer transition shrink-0">
                    <Plus className="size-3.5" />
                    <span>{brochureUrl ? "Replace Brochure" : "Upload Brochure"}</span>
                    <input
                      type="file"
                      accept="image/*,.jpg,.jpeg,.png,.webp,.svg,.gif,.avif,.bmp,.tiff,.heic,.pdf"
                      onChange={handleBrochureUpload}
                      disabled={isUploadingBrochure}
                      className="hidden"
                    />
                  </label>
                </div>

                {brochureUploadProgress !== null && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-amber-700">
                      <span>Uploading brochure...</span>
                      <span>{brochureUploadProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-amber-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-600 transition-all duration-150"
                        style={{ width: `${brochureUploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {brochureUrl && (
                  <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-amber-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="size-4 text-amber-600 shrink-0" />
                      <span className="text-xs font-semibold text-slate-800 truncate">
                        {isPdfAsset(brochureUrl, brochureMimeType) ? "PDF Brochure Attached" : "Image Brochure Attached"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setBrochurePreviewModal({
                            title: formData.title || "Property",
                            url: brochureUrl,
                            mimeType: brochureMimeType,
                          })
                        }
                        className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBrochureUrl("");
                          setBrochureMimeType("");
                        }}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Floor Plans & Multi-floor Map Upload Section */}
              <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Layers className="size-4 text-blue-600" />
                    <span className="text-xs font-bold text-slate-800">
                      Interactive Floor Maps / Blueprints
                    </span>
                    <span className="text-[10px] bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full">
                      Total: {floorPlans.length}
                    </span>
                    {floorPlans.length > 0 && (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold px-2 py-0.5 rounded-full">
                        Website: {floorPlans.filter((fp) => fp.showOnWebsite !== false).length}
                      </span>
                    )}
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer transition">
                    <Plus className="size-3.5" />
                    <span>Upload Floor Map</span>
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp,image/jpg"
                      onChange={handleFloorPlanUpload}
                      disabled={isUploadingFloorPlan}
                      className="hidden"
                    />
                  </label>
                </div>

                {floorPlanUploadProgress !== null && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-blue-700">
                      <span>Uploading floor blueprint map...</span>
                      <span>{floorPlanUploadProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all duration-150"
                        style={{ width: `${floorPlanUploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {floorPlans.length === 0 ? (
                  <div className="text-center py-3.5 border border-dashed border-blue-200 rounded-lg bg-white/60">
                    <p className="text-xs text-slate-500">
                      No floor maps uploaded. If this property has multiple floors, click &quot;Upload Floor Map&quot; to add floor blueprints with interactive pins.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {floorPlans.map((fp, idx) => (
                      <div
                        key={idx}
                        className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="size-12 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                            <img
                              src={fp.planImageUrl}
                              alt={fp.floorName}
                              className="size-full object-contain"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 24 24' fill='none' stroke='%233b82f6' stroke-width='1.5'%3E%3Cpolygon points='12 2 2 7 12 12 22 7 12 2'/%3E%3Cpolyline points='2 17 12 22 22 17'/%3E%3C/svg%3E";
                              }}
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-700">
                                Floor #{idx + 1}:
                              </span>
                              <input
                                type="text"
                                value={fp.floorName}
                                onChange={(e) =>
                                  updateFloorPlanItem(idx, "floorName", e.target.value)
                                }
                                placeholder="e.g. Ground Floor, 1st Floor"
                                className="text-xs font-semibold px-2 py-0.5 border border-slate-200 rounded focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {fp.hotspots?.length || 1} interactive pins configured
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={fp.showOnWebsite !== false}
                              onChange={(e) =>
                                updateFloorPlanItem(idx, "showOnWebsite", e.target.checked)
                              }
                              className="size-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                            <span>Show on Website</span>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewMedia({
                                title: fp.floorName || `Floor #${idx + 1}`,
                                propertyId: "FLOOR",
                                images: floorPlans.map((item) => item.planImageUrl),
                                currentIndex: idx,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-[11px] font-semibold transition cursor-pointer"
                            title="Preview Floor Map"
                          >
                            <Eye className="size-3.5" />
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFloorPlan(idx)}
                            className="text-red-500 hover:text-red-700 text-xs font-semibold px-2 py-1 rounded hover:bg-red-50 transition cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Owner (Mandatory) *
                  </label>
                  <InfiniteScrollSelect
                    value={formData.ownerId}
                    onChange={(val, label) => {
                      setFormData({ ...formData, ownerId: val });
                      if (label) setSelectedOwnerLabel(label);
                    }}
                    placeholder="-- Search / Choose Landlord or Owner --"
                    options={ownerOptions}
                    isLoading={ownerIsLoading}
                    hasNextPage={ownerHasNextPage}
                    isFetchingNextPage={ownerIsFetchingNextPage}
                    fetchNextPage={handleOwnerFetchNextPage}
                    onSearchChange={handleOwnerSearchChange}
                    onOpen={handleOwnerOpen}
                    selectedLabel={selectedOwnerLabel}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Property Type (from Master Settings) *
                  </label>
                  <SearchSelect
                    value={formData.propertyType}
                    onChange={(val) =>
                      setFormData({
                        ...formData,
                        propertyType: val,
                        propertyCategory: inferPropertyCategory(val),
                        ...(isPlotPropertyType(val)
                          ? { pricingMode: "per_sqft" }
                          : {}),
                      })
                    }
                    placeholder="Search / Select Property Type..."
                    options={propertyTypeSelectOptions}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Property Category *
                </label>
                <select
                  value={formData.propertyCategory}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      propertyCategory: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Land">Land</option>
                  <option value="Special Investment">Special Investment</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transaction Type *
                  </label>
                  <SearchSelect
                    value={formData.transactionType}
                    onChange={(val) =>
                      setFormData({ ...formData, transactionType: val })
                    }
                    placeholder="Search / Select Transaction..."
                    options={transactionTypeSelectOptions}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) =>
                      setFormData({ ...formData, city: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status*
                  </label>
                  <SearchSelect
                    value={formData.status}
                    onChange={(val) =>
                      setFormData({ ...formData, status: val })
                    }
                    placeholder="Search / Select Status..."
                    options={propertyStatusSelectOptions}
                  />
                </div>
              </div>

              {formData.transactionType === "Sale" && (() => {
                const plotOnly = isPlotPropertyType(formData.propertyType);
                return (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-700">
                        Price Valuation Mode
                      </span>
                      <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
                        {!plotOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setFormData({ ...formData, pricingMode: "overall" })
                            }
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded transition ${
                              formData.pricingMode === "overall"
                                ? "bg-blue-600 text-white"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            Overall Value
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, pricingMode: "per_sqft" })
                          }
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded transition ${
                            plotOnly || formData.pricingMode === "per_sqft"
                              ? "bg-blue-600 text-white"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Per Sq. Ft.
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Price Note (Optional)
                </label>
                <input
                  type="text"
                  value={formData.priceNote}
                  onChange={(e) =>
                    setFormData({ ...formData, priceNote: e.target.value })
                  }
                  placeholder="e.g. Negotiable for immediate closure, excludes stamp duty..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {(() => {
                const plotOnly = isPlotPropertyType(formData.propertyType);
                const effectiveMode =
                  formData.transactionType === "Sale" &&
                  (plotOnly || formData.pricingMode === "per_sqft")
                    ? "per_sqft"
                    : "overall";
                const areaMeta = getPropertyAreaMeta(
                  formData.propertyType,
                  effectiveMode,
                );
                return (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      {formData.transactionType === "Sale" ? (
                        effectiveMode === "per_sqft" ? (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Rate per Sq. Ft. (₹ / sq.ft) *
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={formData.pricePerUnitArea > 0 ? formData.pricePerUnitArea : ""}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  pricePerUnitArea: e.target.value === "" ? 0 : Number(e.target.value),
                                })
                              }
                              placeholder="e.g. 100"
                              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Sale Price (₹) *
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={formData.price > 0 ? formData.price : ""}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  price: e.target.value === "" ? 0 : Number(e.target.value),
                                })
                              }
                              placeholder="e.g. 9500000"
                              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        )
                      ) : (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Monthly Rent (₹) *
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={formData.monthlyRent > 0 ? formData.monthlyRent : ""}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                monthlyRent: e.target.value === "" ? 0 : Number(e.target.value),
                              })
                            }
                            placeholder="e.g. 25000"
                            className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {areaMeta.formLabel}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={formData.carpetArea > 0 ? formData.carpetArea : ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              carpetArea: e.target.value === "" ? 0 : Number(e.target.value),
                            })
                          }
                          placeholder={areaMeta.placeholder}
                          className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Area Description (Optional)
                      </label>
                      <input
                        type="text"
                        value={formData.areaDescription}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            areaDescription: e.target.value,
                          })
                        }
                        placeholder="e.g. 600 sq.ft shop + 400 sq.ft front area"
                        className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    {formData.transactionType === "Sale" &&
                      effectiveMode === "per_sqft" && (
                        <div className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5 flex items-center justify-between">
                          <span>
                            Website Price Display:{" "}
                            <strong>
                              ₹ {(formData.pricePerUnitArea || 0).toLocaleString("en-IN")} / sq.ft
                            </strong>
                          </span>
                          <span>
                            {areaMeta.shortLabel}:{" "}
                            <strong>
                              {(formData.carpetArea || 0).toLocaleString("en-IN")} sq.ft
                            </strong>
                          </span>
                        </div>
                      )}
                  </>
                );
              })()}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Address / Locality *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 100ft Road, Near Metro Station"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {(() => {
                const mapValidation = validateGoogleMapsEmbedInput(
                  formData.googleMapsEmbedUrl,
                );
                return (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Google Maps Embed Location (Optional)
                      </label>
                      <div className="flex items-center gap-2">
                        {mapValidation.valid && mapValidation.embedUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setMapPreviewModal({
                                title: formData.title || "Property Location",
                                subtitle: [formData.address, formData.city]
                                  .filter(Boolean)
                                  .join(", "),
                                embedUrl: mapValidation.embedUrl,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                          >
                            <MapPin className="size-3" />
                            <span>Show Map</span>
                          </button>
                        )}
                        <span className="text-[10px] text-slate-400 font-medium">
                          Embed URL or &lt;iframe&gt; code
                        </span>
                      </div>
                    </div>
                    <input
                      type="text"
                      placeholder='e.g. https://www.google.com/maps/embed?pb=... or <iframe src="..."></iframe>'
                      value={formData.googleMapsEmbedUrl}
                      onChange={(e) =>
                        setFormData({ ...formData, googleMapsEmbedUrl: e.target.value })
                      }
                      className={`w-full px-3 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-2 font-mono text-[11px] ${
                        !mapValidation.valid
                          ? "border-red-400 bg-red-50/40 focus:ring-red-500"
                          : "border-slate-200 focus:ring-blue-500"
                      }`}
                    />
                    {!mapValidation.valid && mapValidation.error ? (
                      <p className="text-[11px] font-semibold text-red-600 mt-1">
                        {mapValidation.error}
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-500 mt-1">
                        In Google Maps: search location &rarr; click <strong>Share</strong> &rarr; <strong>Embed a map</strong> &rarr; copy &amp; paste code here. If left blank, the portal automatically generates a pin from your address &amp; city.
                      </p>
                    )}
                    {mapValidation.valid && mapValidation.embedUrl && (
                      <div className="mt-2 rounded-lg border border-slate-200 overflow-hidden bg-slate-50 p-1.5">
                        <div className="text-[10px] font-semibold text-slate-600 px-1.5 py-0.5 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <span className="inline-block size-1.5 rounded-full bg-emerald-500" />
                            <span>Map Embed Live Preview</span>
                          </span>
                        </div>
                        <div className="w-full h-36 rounded border border-slate-200 overflow-hidden bg-slate-100 mt-1">
                          <iframe
                            src={mapValidation.embedUrl}
                            width="100%"
                            height="100%"
                            style={{ border: 0 }}
                            loading="lazy"
                            title="Property Location Map Preview"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <SocialMediaLinksInput
                value={formData.socialMediaUrls}
                onChange={(next) =>
                  setFormData({ ...formData, socialMediaUrls: next })
                }
                accentColor="blue"
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  About Us (Optional)
                </label>
                <textarea
                  rows={3}
                  value={formData.aboutUs}
                  onChange={(e) =>
                    setFormData({ ...formData, aboutUs: e.target.value })
                  }
                  placeholder="Write a short description or highlights about this property..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                />
              </div>

              {/* Furnishing, Bedrooms, Bathrooms & Amenities from Master Settings */}
              {!hideResidentialSpecs && renderResidentialSpecsSection("blue")}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? "Listing..." : "Save Property"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Property Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
              <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Edit className="size-4 text-indigo-600" />
                Edit Property Details
                {(isLoadingEditData || isMastersLoading) && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 ml-1">
                    <Loader2 className="size-3 animate-spin" />
                    Syncing latest...
                  </span>
                )}
              </h3>
              <button
                type="button"
                onClick={() => {
                  activeEditPropertyIdRef.current = null;
                  setIsLoadingEditData(false);
                  setIsEditModalOpen(false);
                  setEditingPropertyId(null);
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleUpdateProperty}
              className="p-5 overflow-y-auto space-y-3.5"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Property Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Add More Images (Upload)
                    </label>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        Total Images: {existingImages.length + uploadedImages.length}
                      </span>
                      {(existingImages.length + uploadedImages.length) > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Website: {[...existingImages, ...uploadedImages].filter((u) => !hiddenWebsiteImages.includes(u)).length}
                        </span>
                      )}
                    </div>
                  </div>
                  <input
                    type="file"
                    multiple
                    accept="image/*,.jpg,.jpeg,.png,.webp,.svg,.gif,.avif,.bmp,.tiff,.heic"
                    onChange={handleImageUpload}
                    disabled={isUploading}
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                  />
                  {imageUploadProgress !== null && (
                    <div className="mt-1.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-700">
                        <span>Uploading image(s)...</span>
                        <span>{imageUploadProgress}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-indigo-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 transition-all duration-150"
                          style={{ width: `${imageUploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {/* Existing & Uploaded Images List in Edit Modal */}
                  {(existingImages.length > 0 || uploadedImages.length > 0) && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-2">
                      {existingImages.map((imgUrl, idx) => {
                        const showOnWebsite = !hiddenWebsiteImages.includes(imgUrl);
                        const allImgs = [...existingImages, ...uploadedImages];
                        const isCover =
                          (selectedFeaturedImage || allImgs[0]) === imgUrl;
                        return (
                          <div
                            key={`exist-${idx}`}
                            className={`rounded-xl border bg-white overflow-hidden shadow-2xs flex flex-col ${
                              isCover ? "border-amber-500 ring-1 ring-amber-400" : "border-slate-200"
                            }`}
                          >
                            <div className="relative h-24 bg-slate-100 group">
                              <img
                                src={imgUrl}
                                alt={`Existing Photo ${idx + 1}`}
                                className="size-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 24 24' fill='none' stroke='%233b82f6' stroke-width='1.5'%3E%3Crect width='18' height='18' x='3' y='3' rx='2' ry='2'/%3E%3Ccircle cx='9' cy='9' r='2'/%3E%3Cpath d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'/%3E%3C/svg%3E";
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => setSelectedFeaturedImage(imgUrl)}
                                className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold transition cursor-pointer ${
                                  isCover
                                    ? "bg-amber-500 text-white shadow-xs"
                                    : "bg-black/65 text-white hover:bg-amber-500"
                                }`}
                                title="Set as Cover Image"
                              >
                                {isCover ? "★ Cover" : "Set Cover"}
                              </button>
                              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/65 text-white text-[9px] font-semibold">
                                Saved
                              </span>
                              <div className="absolute top-1 right-1 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewMedia({
                                      title: formData.title || "Property Photo Preview",
                                      propertyId: "EDIT",
                                      images: allImgs,
                                      currentIndex: idx,
                                    })
                                  }
                                  className="p-1 rounded-md bg-slate-900/75 text-white hover:bg-blue-600 transition cursor-pointer"
                                  title="Preview Image"
                                >
                                  <Eye className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeExistingImage(idx)}
                                  className="p-1 rounded-md bg-red-600/85 text-white hover:bg-red-700 transition text-[11px] leading-none font-bold cursor-pointer"
                                  title="Remove Image"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                            <label className="px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 bg-slate-50 border-t border-slate-200 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={showOnWebsite}
                                onChange={() => toggleWebsiteImageVisibility(imgUrl)}
                                className="size-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                              />
                              <span className="truncate">Show on Website</span>
                            </label>
                          </div>
                        );
                      })}
                      {uploadedImages.map((imgUrl, idx) => {
                        const showOnWebsite = !hiddenWebsiteImages.includes(imgUrl);
                        const allImgs = [...existingImages, ...uploadedImages];
                        const isCover =
                          (selectedFeaturedImage || allImgs[0]) === imgUrl;
                        return (
                          <div
                            key={`new-${idx}`}
                            className={`rounded-xl border bg-white overflow-hidden shadow-2xs flex flex-col ${
                              isCover ? "border-amber-500 ring-1 ring-amber-400" : "border-emerald-400"
                            }`}
                          >
                            <div className="relative h-24 bg-slate-100 group">
                              <img
                                src={imgUrl}
                                alt={`New Upload ${idx + 1}`}
                                className="size-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 24 24' fill='none' stroke='%233b82f6' stroke-width='1.5'%3E%3Crect width='18' height='18' x='3' y='3' rx='2' ry='2'/%3E%3Ccircle cx='9' cy='9' r='2'/%3E%3Cpath d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'/%3E%3C/svg%3E";
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => setSelectedFeaturedImage(imgUrl)}
                                className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold transition cursor-pointer ${
                                  isCover
                                    ? "bg-amber-500 text-white shadow-xs"
                                    : "bg-black/65 text-white hover:bg-amber-500"
                                }`}
                                title="Set as Cover Image"
                              >
                                {isCover ? "★ Cover" : "Set Cover"}
                              </button>
                              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[9px] font-semibold">
                                New
                              </span>
                              <div className="absolute top-1 right-1 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewMedia({
                                      title: formData.title || "Property Photo Preview",
                                      propertyId: "EDIT",
                                      images: allImgs,
                                      currentIndex: existingImages.length + idx,
                                    })
                                  }
                                  className="p-1 rounded-md bg-slate-900/75 text-white hover:bg-blue-600 transition cursor-pointer"
                                  title="Preview Image"
                                >
                                  <Eye className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeUploadedImage(idx)}
                                  className="p-1 rounded-md bg-red-600/85 text-white hover:bg-red-700 transition text-[11px] leading-none font-bold cursor-pointer"
                                  title="Remove Image"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                            <label className="px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 bg-slate-50 border-t border-slate-200 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={showOnWebsite}
                                onChange={() => toggleWebsiteImageVisibility(imgUrl)}
                                className="size-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                              />
                              <span className="truncate">Show on Website</span>
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Brochure Upload Section (Add Modal) */}
              <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-amber-600" />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        Property Brochure (Images &amp; PDF)
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Available for client download after website inquiry
                      </span>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 cursor-pointer transition shrink-0">
                    <Plus className="size-3.5" />
                    <span>{brochureUrl ? "Replace Brochure" : "Upload Brochure"}</span>
                    <input
                      type="file"
                      accept="image/*,.jpg,.jpeg,.png,.webp,.svg,.gif,.avif,.bmp,.tiff,.heic,.pdf"
                      onChange={handleBrochureUpload}
                      disabled={isUploadingBrochure}
                      className="hidden"
                    />
                  </label>
                </div>

                {brochureUploadProgress !== null && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-amber-700">
                      <span>Uploading brochure...</span>
                      <span>{brochureUploadProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-amber-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-600 transition-all duration-150"
                        style={{ width: `${brochureUploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {brochureUrl && (
                  <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-amber-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="size-4 text-amber-600 shrink-0" />
                      <span className="text-xs font-semibold text-slate-800 truncate">
                        {isPdfAsset(brochureUrl, brochureMimeType) ? "PDF Brochure Attached" : "Image Brochure Attached"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setBrochurePreviewModal({
                            title: formData.title || "Property",
                            url: brochureUrl,
                            mimeType: brochureMimeType,
                          })
                        }
                        className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBrochureUrl("");
                          setBrochureMimeType("");
                        }}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Floor Plans & Multi-floor Map Upload Section */}
              <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Layers className="size-4 text-blue-600" />
                    <span className="text-xs font-bold text-slate-800">
                      Interactive Floor Maps / Blueprints
                    </span>
                    <span className="text-[10px] bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full">
                      Total: {floorPlans.length}
                    </span>
                    {floorPlans.length > 0 && (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold px-2 py-0.5 rounded-full">
                        Website: {floorPlans.filter((fp) => fp.showOnWebsite !== false).length}
                      </span>
                    )}
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer transition">
                    <Plus className="size-3.5" />
                    <span>Upload Floor Map</span>
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp,image/jpg"
                      onChange={handleFloorPlanUpload}
                      disabled={isUploadingFloorPlan}
                      className="hidden"
                    />
                  </label>
                </div>

                {floorPlanUploadProgress !== null && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-blue-700">
                      <span>Uploading floor blueprint map...</span>
                      <span>{floorPlanUploadProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all duration-150"
                        style={{ width: `${floorPlanUploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {floorPlans.length === 0 ? (
                  <div className="text-center py-3.5 border border-dashed border-blue-200 rounded-lg bg-white/60">
                    <p className="text-xs text-slate-500">
                      No floor maps uploaded. If this property has multiple floors, click &quot;Upload Floor Map&quot; to add floor blueprints with interactive pins.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {floorPlans.map((fp, idx) => (
                      <div
                        key={idx}
                        className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="size-12 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                            <img
                              src={fp.planImageUrl}
                              alt={fp.floorName}
                              className="size-full object-contain"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 24 24' fill='none' stroke='%233b82f6' stroke-width='1.5'%3E%3Cpolygon points='12 2 2 7 12 12 22 7 12 2'/%3E%3Cpolyline points='2 17 12 22 22 17'/%3E%3C/svg%3E";
                              }}
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-700">
                                Floor #{idx + 1}:
                              </span>
                              <input
                                type="text"
                                value={fp.floorName}
                                onChange={(e) =>
                                  updateFloorPlanItem(idx, "floorName", e.target.value)
                                }
                                placeholder="e.g. Ground Floor, 1st Floor"
                                className="text-xs font-semibold px-2 py-0.5 border border-slate-200 rounded focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {fp.hotspots?.length || 1} interactive pins configured
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={fp.showOnWebsite !== false}
                              onChange={(e) =>
                                updateFloorPlanItem(idx, "showOnWebsite", e.target.checked)
                              }
                              className="size-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                            <span>Show on Website</span>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewMedia({
                                title: fp.floorName || `Floor #${idx + 1}`,
                                propertyId: "FLOOR",
                                images: floorPlans.map((item) => item.planImageUrl),
                                currentIndex: idx,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-[11px] font-semibold transition cursor-pointer"
                            title="Preview Floor Map"
                          >
                            <Eye className="size-3.5" />
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFloorPlan(idx)}
                            className="text-red-500 hover:text-red-700 text-xs font-semibold px-2 py-1 rounded hover:bg-red-50 transition cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Owner (Mandatory) *
                  </label>
                  <InfiniteScrollSelect
                    value={formData.ownerId}
                    onChange={(val, label) => {
                      setFormData({ ...formData, ownerId: val });
                      if (label) setSelectedOwnerLabel(label);
                    }}
                    placeholder="-- Search / Choose Landlord or Owner --"
                    options={ownerOptions}
                    isLoading={ownerIsLoading}
                    hasNextPage={ownerHasNextPage}
                    isFetchingNextPage={ownerIsFetchingNextPage}
                    fetchNextPage={handleOwnerFetchNextPage}
                    onSearchChange={handleOwnerSearchChange}
                    onOpen={handleOwnerOpen}
                    selectedLabel={selectedOwnerLabel}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Property Type (from Master Settings) *
                  </label>
                  <SearchSelect
                    value={formData.propertyType}
                    onChange={(val) =>
                      setFormData({
                        ...formData,
                        propertyType: val,
                        propertyCategory: inferPropertyCategory(val),
                        ...(isPlotPropertyType(val)
                          ? { pricingMode: "per_sqft" }
                          : {}),
                      })
                    }
                    placeholder="Search / Select Property Type..."
                    options={propertyTypeSelectOptions}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Property Category *
                </label>
                <select
                  value={formData.propertyCategory}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      propertyCategory: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Land">Land</option>
                  <option value="Special Investment">Special Investment</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transaction Type *
                  </label>
                  <SearchSelect
                    value={formData.transactionType}
                    onChange={(val) =>
                      setFormData({ ...formData, transactionType: val })
                    }
                    placeholder="Search / Select Transaction..."
                    options={transactionTypeSelectOptions}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) =>
                      setFormData({ ...formData, city: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status*
                  </label>
                  <SearchSelect
                    value={formData.status}
                    onChange={(val) =>
                      setFormData({ ...formData, status: val })
                    }
                    placeholder="Search / Select Status..."
                    options={propertyStatusSelectOptions}
                  />
                </div>
              </div>

              {formData.transactionType === "Sale" && (() => {
                const plotOnly = isPlotPropertyType(formData.propertyType);
                return (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-700">
                        Price Valuation Mode
                      </span>
                      <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
                        {!plotOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setFormData({ ...formData, pricingMode: "overall" })
                            }
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded transition ${
                              formData.pricingMode === "overall"
                                ? "bg-indigo-600 text-white"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            Overall Value
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, pricingMode: "per_sqft" })
                          }
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded transition ${
                            plotOnly || formData.pricingMode === "per_sqft"
                              ? "bg-indigo-600 text-white"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Per Sq. Ft.
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Price Note (Optional)
                </label>
                <input
                  type="text"
                  value={formData.priceNote}
                  onChange={(e) =>
                    setFormData({ ...formData, priceNote: e.target.value })
                  }
                  placeholder="e.g. Negotiable for immediate closure, excludes stamp duty..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {(() => {
                const plotOnly = isPlotPropertyType(formData.propertyType);
                const effectiveMode =
                  formData.transactionType === "Sale" &&
                  (plotOnly || formData.pricingMode === "per_sqft")
                    ? "per_sqft"
                    : "overall";
                const areaMeta = getPropertyAreaMeta(
                  formData.propertyType,
                  effectiveMode,
                );
                return (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      {formData.transactionType === "Sale" ? (
                        effectiveMode === "per_sqft" ? (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Rate per Sq. Ft. (₹ / sq.ft) *
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={formData.pricePerUnitArea > 0 ? formData.pricePerUnitArea : ""}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  pricePerUnitArea: e.target.value === "" ? 0 : Number(e.target.value),
                                })
                              }
                              placeholder="e.g. 100"
                              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Sale Price (₹) *
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={formData.price > 0 ? formData.price : ""}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  price: e.target.value === "" ? 0 : Number(e.target.value),
                                })
                              }
                              placeholder="e.g. 9500000"
                              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>
                        )
                      ) : (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Monthly Rent (₹) *
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={formData.monthlyRent > 0 ? formData.monthlyRent : ""}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                monthlyRent: e.target.value === "" ? 0 : Number(e.target.value),
                              })
                            }
                            placeholder="e.g. 25000"
                            className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {areaMeta.formLabel}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={formData.carpetArea > 0 ? formData.carpetArea : ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              carpetArea: e.target.value === "" ? 0 : Number(e.target.value),
                            })
                          }
                          placeholder={areaMeta.placeholder}
                          className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Area Description (Optional)
                      </label>
                      <input
                        type="text"
                        value={formData.areaDescription}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            areaDescription: e.target.value,
                          })
                        }
                        placeholder="e.g. 600 sq.ft shop + 400 sq.ft front area"
                        className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {formData.transactionType === "Sale" &&
                      effectiveMode === "per_sqft" && (
                        <div className="text-[11px] text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-1.5 flex items-center justify-between">
                          <span>
                            Website Price Display:{" "}
                            <strong>
                              ₹ {(formData.pricePerUnitArea || 0).toLocaleString("en-IN")} / sq.ft
                            </strong>
                          </span>
                          <span>
                            {areaMeta.shortLabel}:{" "}
                            <strong>
                              {(formData.carpetArea || 0).toLocaleString("en-IN")} sq.ft
                            </strong>
                          </span>
                        </div>
                      )}
                  </>
                );
              })()}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Address / Locality *
                </label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {(() => {
                const mapValidation = validateGoogleMapsEmbedInput(
                  formData.googleMapsEmbedUrl,
                );
                return (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Google Maps Embed Location (Optional)
                      </label>
                      <div className="flex items-center gap-2">
                        {mapValidation.valid && mapValidation.embedUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setMapPreviewModal({
                                title: formData.title || "Property Location",
                                subtitle: [formData.address, formData.city]
                                  .filter(Boolean)
                                  .join(", "),
                                embedUrl: mapValidation.embedUrl,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                          >
                            <MapPin className="size-3" />
                            <span>Show Map</span>
                          </button>
                        )}
                        <span className="text-[10px] text-slate-400 font-medium">
                          Embed URL or &lt;iframe&gt; code
                        </span>
                      </div>
                    </div>
                    <input
                      type="text"
                      placeholder='e.g. https://www.google.com/maps/embed?pb=... or <iframe src="..."></iframe>'
                      value={formData.googleMapsEmbedUrl}
                      onChange={(e) =>
                        setFormData({ ...formData, googleMapsEmbedUrl: e.target.value })
                      }
                      className={`w-full px-3 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-2 font-mono text-[11px] ${
                        !mapValidation.valid
                          ? "border-red-400 bg-red-50/40 focus:ring-red-500"
                          : "border-slate-200 focus:ring-indigo-500"
                      }`}
                    />
                    {!mapValidation.valid && mapValidation.error ? (
                      <p className="text-[11px] font-semibold text-red-600 mt-1">
                        {mapValidation.error}
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-500 mt-1">
                        In Google Maps: search location &rarr; click <strong>Share</strong> &rarr; <strong>Embed a map</strong> &rarr; copy &amp; paste code here. If left blank, the portal automatically generates a pin from your address &amp; city.
                      </p>
                    )}
                    {mapValidation.valid && mapValidation.embedUrl && (
                      <div className="mt-2 rounded-lg border border-slate-200 overflow-hidden bg-slate-50 p-1.5">
                        <div className="text-[10px] font-semibold text-slate-600 px-1.5 py-0.5 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <span className="inline-block size-1.5 rounded-full bg-emerald-500" />
                            <span>Map Embed Live Preview</span>
                          </span>
                        </div>
                        <div className="w-full h-36 rounded border border-slate-200 overflow-hidden bg-slate-100 mt-1">
                          <iframe
                            src={mapValidation.embedUrl}
                            width="100%"
                            height="100%"
                            style={{ border: 0 }}
                            loading="lazy"
                            title="Property Location Map Preview"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <SocialMediaLinksInput
                value={formData.socialMediaUrls}
                onChange={(next) =>
                  setFormData({ ...formData, socialMediaUrls: next })
                }
                accentColor="indigo"
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  About Us (Optional)
                </label>
                <textarea
                  rows={3}
                  value={formData.aboutUs}
                  onChange={(e) =>
                    setFormData({ ...formData, aboutUs: e.target.value })
                  }
                  placeholder="Write a short description or highlights about this property..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                />
              </div>

              {/* Furnishing, Bedrooms, Bathrooms & Amenities in Edit Modal */}
              {!hideResidentialSpecs && renderResidentialSpecsSection("indigo")}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    activeEditPropertyIdRef.current = null;
                    setIsLoadingEditData(false);
                    setIsEditModalOpen(false);
                    setEditingPropertyId(null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? "Updating..." : "Update Property"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Lightbox / Modal */}
      {previewMedia && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 animate-in fade-in"
          onClick={() => setPreviewMedia(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="w-full flex items-center justify-between text-white pb-3 px-1">
              <div>
                <div className="text-sm font-bold flex items-center gap-2">
                  <span className="font-mono text-blue-400">
                    [{previewMedia.propertyId}]
                  </span>
                  <span>{previewMedia.title}</span>
                </div>
                {previewMedia.images.length > 1 && (
                  <div className="text-xs text-slate-300">
                    Photo {previewMedia.currentIndex + 1} of{" "}
                    {previewMedia.images.length}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewMedia(null)}
                className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-full transition cursor-pointer"
                title="Close"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Main Image Display */}
            <div className="relative w-full flex items-center justify-center bg-black/40 rounded-2xl overflow-hidden border border-white/10 max-h-[75vh]">
              <img
                src={previewMedia.images[previewMedia.currentIndex]}
                alt={previewMedia.title}
                className="max-h-[72vh] w-auto max-w-full object-contain rounded-xl select-none"
              />

              {/* Prev / Next controls if multiple images */}
              {previewMedia.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewMedia((prev) =>
                        prev
                          ? {
                              ...prev,
                              currentIndex:
                                (prev.currentIndex - 1 + prev.images.length) %
                                prev.images.length,
                            }
                          : null,
                      )
                    }
                    className="absolute left-3 p-2 text-white bg-black/60 hover:bg-black/90 rounded-full border border-white/20 transition cursor-pointer"
                    title="Previous Photo"
                  >
                    <ChevronLeft className="size-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewMedia((prev) =>
                        prev
                          ? {
                              ...prev,
                              currentIndex:
                                (prev.currentIndex + 1) % prev.images.length,
                            }
                          : null,
                      )
                    }
                    className="absolute right-3 p-2 text-white bg-black/60 hover:bg-black/90 rounded-full border border-white/20 transition cursor-pointer"
                    title="Next Photo"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails row if multiple images */}
            {previewMedia.images.length > 1 && (
              <div className="flex items-center gap-2 mt-3 overflow-x-auto max-w-full py-1 px-2">
                {previewMedia.images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setPreviewMedia((prev) =>
                        prev ? { ...prev, currentIndex: idx } : null,
                      )
                    }
                    className={`relative w-14 h-14 rounded-lg overflow-hidden border-2 transition flex-shrink-0 cursor-pointer ${
                      idx === previewMedia.currentIndex
                        ? "border-blue-500 ring-2 ring-blue-400"
                        : "border-white/20 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {/* MODAL: PROPERTY STATUS & CLIENT ALLOCATION (Like Project Section) */}
      {isStatusModalOpen && statusTargetProperty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                  <FolderLock className="size-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    {statusTargetProperty.title}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {statusTargetProperty.propertyId} • {statusTargetProperty.propertyCategory} ({statusTargetProperty.propertyType})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsStatusModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-lg hover:bg-slate-200"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleUpdatePropertyStatus} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    Carpet / Built-up Area
                  </span>
                  <span className="font-bold text-slate-800">
                    {statusTargetProperty.areaDetails?.carpetArea || statusTargetProperty.areaDetails?.builtUpArea || 0} {statusTargetProperty.areaDetails?.areaUnit}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    Price / Rent
                  </span>
                  <span className="font-bold text-slate-900 font-mono">
                    {statusTargetProperty.pricing?.price
                      ? `₹${Number(statusTargetProperty.pricing.price).toLocaleString("en-IN")}`
                      : statusTargetProperty.pricing?.monthlyRent
                        ? `₹${Number(statusTargetProperty.pricing.monthlyRent).toLocaleString("en-IN")}/mo`
                        : "Negotiable"}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Change Property Status *
                </label>
                <select
                  value={propertyStatusForm.status}
                  onChange={(e) =>
                    setPropertyStatusForm({
                      ...propertyStatusForm,
                      status: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  <option value="Available">Available (Active for Sale/Rent)</option>
                  <option value="Hold">Hold (Temporary Token Hold)</option>
                  <option value="Booked">Booked (Reserved with Buyer)</option>
                  <option value="Sold">Sold (Contract Closed)</option>
                  <option value="Rented">Rented</option>
                  <option value="Leased">Leased</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>

              {/* Client Allocation Section (Existing vs. New Client) */}
              {(propertyStatusForm.status === "Booked" ||
                propertyStatusForm.status === "Sold" ||
                propertyStatusForm.status === "Hold" ||
                propertyStatusForm.status === "Rented" ||
                propertyStatusForm.status === "Leased") && (
                <div className="space-y-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-800">
                      Buyer / Client Allocation
                    </label>
                    <div className="flex items-center gap-1 bg-slate-200/80 p-0.5 rounded-lg text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setClientSelectionMode("existing")}
                        className={`px-2 py-0.5 rounded-md transition ${
                          clientSelectionMode === "existing"
                            ? "bg-white text-emerald-700 shadow-2xs font-bold"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Existing Client
                      </button>
                      <button
                        type="button"
                        onClick={() => setClientSelectionMode("new")}
                        className={`px-2 py-0.5 rounded-md transition ${
                          clientSelectionMode === "new"
                            ? "bg-white text-emerald-700 shadow-2xs font-bold"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        + New Client
                      </button>
                    </div>
                  </div>

                  {clientSelectionMode === "existing" ? (
                    <div>
                      <select
                        value={propertyStatusForm.clientId}
                        onChange={(e) =>
                          setPropertyStatusForm({
                            ...propertyStatusForm,
                            clientId: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                      >
                        <option value="">
                          -- Choose Buyer Client from CRM Directory --
                        </option>
                        {clientsList.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.clientName} ({c.phone})
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Select a buyer client to log this property in their Client Track Record & Document Locker.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 pt-1 border-t border-slate-200/60 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                            Client Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Full Name"
                            value={newClientForm.clientName}
                            onChange={(e) =>
                              setNewClientForm({
                                ...newClientForm,
                                clientName: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                            Phone Number *
                          </label>
                          <input
                            type="tel"
                            required
                            placeholder="e.g. 9876543210"
                            value={newClientForm.phone}
                            onChange={(e) =>
                              setNewClientForm({
                                ...newClientForm,
                                phone: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                            Email (Optional)
                          </label>
                          <input
                            type="email"
                            placeholder="client@example.com"
                            value={newClientForm.email}
                            onChange={(e) =>
                              setNewClientForm({
                                ...newClientForm,
                                email: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                            Company (Optional)
                          </label>
                          <input
                            type="text"
                            placeholder="Company Name"
                            value={newClientForm.companyName}
                            onChange={(e) =>
                              setNewClientForm({
                                ...newClientForm,
                                companyName: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                          Address / Location
                        </label>
                        <input
                          type="text"
                          placeholder="Residential / City Address"
                          value={newClientForm.address}
                          onChange={(e) =>
                            setNewClientForm({
                              ...newClientForm,
                              address: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Audit Notes / Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Agreement signed, Token received, Loan applied..."
                  value={propertyStatusForm.notes}
                  onChange={(e) =>
                    setPropertyStatusForm({
                      ...propertyStatusForm,
                      notes: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsStatusModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-lg shadow-xs transition disabled:opacity-50 cursor-pointer"
                >
                  {isUpdatingStatus ? "Updating..." : "Save Status & Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {brochurePreviewModal && (
        <BrochurePreviewModal
          isOpen={Boolean(brochurePreviewModal)}
          onClose={() => setBrochurePreviewModal(null)}
          title={brochurePreviewModal.title}
          brochureUrl={brochurePreviewModal.url}
          mimeType={brochurePreviewModal.mimeType}
        />
      )}

      {mapPreviewModal && (
        <MapPreviewModal
          isOpen={Boolean(mapPreviewModal)}
          onClose={() => setMapPreviewModal(null)}
          title={mapPreviewModal.title}
          subtitle={mapPreviewModal.subtitle}
          embedUrl={mapPreviewModal.embedUrl}
        />
      )}

      <RestorePromptModal
        pendingRestore={pendingRestore}
        restoring={restoring}
        onConfirm={confirmRestore}
        onCancel={cancelRestore}
      />
    </div>
  );
}
