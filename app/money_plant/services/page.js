"use client";

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LayoutGrid, List, Loader2, Plus, Search } from "lucide-react";
import { ServiceCard } from "@/components/services/service-card";
import { ServiceDialog } from "@/components/services/service-dialog";
import { HomeServicesTable } from "@/components/services/home-services-table";
import { ServiceTable } from "@/components/services/service-table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { adminServiceApi } from '@/services/api';
import { useAdminAuth } from "@/hooks/AdminAuthContext";

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const { toast } = useToast();
  const { getToken } = useAdminAuth();
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [allServices, setAllServices] = useState([]);
  const [tab, setTab] = useState("home");
  const [view, setView] = useState("block");

  const fetchServices = async () => {
    try {
      const token = getToken();
      const response = await adminServiceApi.getAllServices({
        token,
        page,
        search: searchQuery
      });
      setServices(response.data.services);
      setTotalPages(response.data.pagination.totalPages);
      setLoading(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch services",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  // The home page table needs every service, not only the current page.
  const fetchAllServices = async () => {
    try {
      const token = getToken();
      const response = await adminServiceApi.getAllServices({
        token,
        page: 1,
        limit: 500
      });
      setAllServices(response.data.services);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch services for the home page table",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchServices();
  }, [page, searchQuery, getToken]);

  useEffect(() => {
    fetchAllServices();
  }, [getToken]);

  const refreshAll = () => {
    fetchServices();
    fetchAllServices();
  };

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    setPage(1);
  };

  const handleEdit = (service) => {
    setEditingService(service);
    setShowDialog(true);
  };

  const handleAdd = () => {
    setEditingService(null);
    setShowDialog(true);
  };

  const handleDelete = async (serviceId) => {
    try {
      const token = getToken();
      await adminServiceApi.deleteService(token, serviceId);
      toast({
        title: "Success",
        description: "Service deleted successfully",
      });
      refreshAll();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete service",
        variant: "destructive",
      });
    }
  };

  const handleSave = async (formData) => {
    try {
      const token = getToken();
      if (editingService) {
        await adminServiceApi.updateService(token, editingService.id, formData);
        toast({
          title: "Success",
          description: "Service updated successfully",
        });
      } else {
        console.log({ formData });

        await adminServiceApi.createService(token, formData);
        toast({
          title: "Success",
          description: "Service created successfully",
        });
      }
      setShowDialog(false);
      refreshAll();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to save service",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0 p-4 sm:p-6">
      <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Services Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Pick this tab by what you want to change. The client home page shows
            only the services in the home page tables, in that order. The master
            list holds every service.
          </p>
        </div>

        <Button onClick={handleAdd} className="self-start sm:self-auto">
          <Plus className="w-4 h-4 mr-2" />
          Add Service
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6 grid h-auto w-full grid-cols-2 bg-purple-100/50 p-1 sm:inline-flex sm:w-auto">
          <TabsTrigger value="home" className="min-w-0 px-1 py-1.5 text-xs sm:px-4 sm:text-sm">
            Home page<span className="hidden sm:inline"> services</span>
          </TabsTrigger>
          <TabsTrigger value="all" className="min-w-0 px-1 py-1.5 text-xs sm:px-4 sm:text-sm">
            All services<span className="hidden sm:inline"> (master list)</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="home">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <HomeServicesTable
              services={allServices}
              token={getToken()}
              onSaved={refreshAll}
              toast={toast}
            />
          )}
        </TabsContent>

        <TabsContent value="all">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search services..."
                value={searchQuery}
                onChange={handleSearch}
                className="pl-10"
              />
            </div>

            <div className="flex shrink-0 items-center self-start rounded-lg border bg-white p-1 sm:self-auto">
              <Button
                type="button"
                size="sm"
                variant={view === "block" ? "secondary" : "ghost"}
                onClick={() => setView("block")}
                aria-pressed={view === "block"}
              >
                <LayoutGrid className="mr-1 h-4 w-4" />
                Block
              </Button>
              <Button
                type="button"
                size="sm"
                variant={view === "table" ? "secondary" : "ghost"}
                onClick={() => setView("table")}
                aria-pressed={view === "table"}
              >
                <List className="mr-1 h-4 w-4" />
                Table
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <>
              {view === "block" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                  {services.map((service) => (
                    <ServiceCard
                      key={service.id}
                      service={service}
                      onEdit={() => handleEdit(service)}
                      onDelete={() => handleDelete(service.id)}
                    />
                  ))}
                </div>
              ) : (
                <ServiceTable
                  services={services}
                  onEdit={(service) => handleEdit(service)}
                  onDelete={(service) => handleDelete(service.id)}
                />
              )}

              {services.length === 0 && (
                <div className="text-center text-gray-500 mt-8">
                  No services found
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex justify-center mt-6 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

      <ServiceDialog
        open={showDialog}
        onClose={() => setShowDialog(false)}
        service={editingService}
        onSave={handleSave}
      />
    </div>
  );
}
