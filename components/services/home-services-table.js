"use client";

import { useEffect, useMemo, useState } from "react";
import { GripVertical, Loader2, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminServiceApi, loadImageURI } from "@/services/api";

const MAX_HOME = 12;
const APP_ROW_LIMIT = 8;

// The client home page has one row for each category, in this order.
const SECTIONS = [
  { value: "FREELANCE", title: "Freelance services", hint: "Remote jobs" },
  { value: "HOUSEHOLD", title: "Household services", hint: "On-site jobs" },
];

const sectionOf = (service) =>
  SECTIONS.some((section) => section.value === service.category)
    ? service.category
    : "OTHER";

const orderRank = (service) =>
  service.homeOrder > 0 ? service.homeOrder : Number.MAX_SAFE_INTEGER;

const sortPicked = (list) =>
  [...list].sort(
    (a, b) => orderRank(a) - orderRank(b) || a.name.localeCompare(b.name)
  );

// Keep one list, grouped by section, so the saved order is unique for every row.
const groupRows = (list) => {
  const sorted = sortPicked(list);
  const groups = SECTIONS.map((section) =>
    sorted.filter((service) => sectionOf(service) === section.value)
  );
  const other = sorted.filter((service) => sectionOf(service) === "OTHER");
  return [...groups.flat(), ...other];
};

function Thumb({ service }) {
  const src = service.imageUrl ? loadImageURI(service.imageUrl) : null;
  return (
    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md border bg-gray-100 sm:h-10 sm:w-10">
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-400">
          No image
        </div>
      )}
    </div>
  );
}

// Drag and drop tables for the home page pick and order, one table per category.
// The app shows the same two rows, so the admin page matches the client view.
export function HomeServicesTable({ services, token, onSaved, toast }) {
  const picked = useMemo(
    () => groupRows(services.filter((service) => service.showOnHome)),
    [services]
  );

  const [rows, setRows] = useState(picked);
  const [saving, setSaving] = useState(false);
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setRows(picked);
  }, [picked]);

  const rowsOf = (sectionValue) =>
    rows.filter((service) => sectionOf(service) === sectionValue);

  const dragged = rows.find((row) => row.id === dragId) || null;

  const others = useMemo(() => {
    const query = search.trim().toLowerCase();
    return services
      .filter((service) => !rows.some((row) => row.id === service.id))
      .filter(
        (service) =>
          !query ||
          service.name.toLowerCase().includes(query) ||
          String(service.category || "").toLowerCase().includes(query)
      );
  }, [services, rows, search]);

  const persist = async (nextRows, removed = []) => {
    if (!token) return;
    setSaving(true);
    try {
      await Promise.all([
        ...nextRows.map((service, index) =>
          adminServiceApi.setHomeOrder(token, service.id, true, index + 1)
        ),
        ...removed.map((service) =>
          adminServiceApi.setHomeOrder(token, service.id, false, 0)
        ),
      ]);
      onSaved?.();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to save the home page order",
        variant: "destructive",
      });
      onSaved?.();
    } finally {
      setSaving(false);
    }
  };

  const resetDrag = () => {
    setDragId(null);
    setOverId(null);
  };

  const handleDrop = (targetId) => {
    if (!dragId || dragId === targetId) {
      resetDrag();
      return;
    }
    const moved = rows.find((row) => row.id === dragId);
    const target = rows.find((row) => row.id === targetId);
    if (!moved || !target || sectionOf(moved) !== sectionOf(target)) {
      resetDrag();
      return;
    }

    const sectionRows = rowsOf(sectionOf(target));
    const fromIndex = sectionRows.findIndex((row) => row.id === dragId);
    const toIndex = sectionRows.findIndex((row) => row.id === targetId);
    const reordered = [...sectionRows];
    const [item] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, item);

    const next = groupRows([
      ...rows.filter((row) => sectionOf(row) !== sectionOf(target)),
      ...reordered,
    ]);
    setRows(next);
    resetDrag();
    persist(next);
  };

  const remove = (service) => {
    const next = rows.filter((row) => row.id !== service.id);
    setRows(next);
    persist(next, [service]);
  };

  const add = (service) => {
    if (rows.length >= MAX_HOME) {
      toast({
        title: "Home page is full",
        description: `The home page shows up to ${MAX_HOME} services.`,
        variant: "destructive",
      });
      return;
    }
    const next = groupRows([...rows, service]);
    setRows(next);
    persist(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">Home page services</h2>
          <p className="mt-1 text-xs text-gray-500">
            The client home page has two rows: Freelance and Household. Drag a
            row inside its table to change the order. The app shows up to{" "}
            {APP_ROW_LIMIT} services in each row, and {MAX_HOME} in total.
          </p>
        </div>
        {saving && (
          <span className="flex items-center gap-2 text-xs text-gray-500">
            <Loader2 className="h-3 w-3 animate-spin" />
            Saving
          </span>
        )}
      </div>

      {SECTIONS.map((section) => {
        const sectionRows = rowsOf(section.value);
        const position = (service) =>
          rows.findIndex((row) => row.id === service.id) + 1;

        return (
          <div key={section.value} className="rounded-lg border bg-white">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b px-3 py-3 sm:px-4">
              <div>
                <h3 className="text-sm font-semibold">{section.title}</h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  {section.hint} · {sectionRows.length} on the home page
                </p>
              </div>
              {sectionRows.length > APP_ROW_LIMIT && (
                <span className="text-xs text-amber-600">
                  The app shows only the first {APP_ROW_LIMIT}
                </span>
              )}
            </div>

            {sectionRows.length === 0 ? (
              <p className="px-4 py-6 text-sm text-gray-500">
                No {section.hint.toLowerCase()} on the home page yet. Add one
                from the list below.
              </p>
            ) : (
              <ul className="divide-y">
                {sectionRows.map((service) => (
                  <li
                    key={service.id}
                    draggable
                    onDragStart={() => setDragId(service.id)}
                    onDragEnd={resetDrag}
                    onDragOver={(event) => {
                      if (dragged && sectionOf(service) !== sectionOf(dragged)) {
                        return;
                      }
                      event.preventDefault();
                      setOverId(service.id);
                    }}
                    onDragLeave={() =>
                      setOverId((current) =>
                        current === service.id ? null : current
                      )
                    }
                    onDrop={(event) => {
                      event.preventDefault();
                      handleDrop(service.id);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4 ${
                      dragId === service.id ? "opacity-50" : ""
                    } ${
                      overId === service.id && dragId !== service.id
                        ? "bg-purple-50"
                        : ""
                    }`}
                  >
                    <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-gray-400" />
                    <span className="w-5 shrink-0 text-right text-xs text-gray-500">
                      {position(service)}
                    </span>
                    <Thumb service={service} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {service.name}
                        {!service.isActive && (
                          <span className="ml-2 text-xs font-normal text-amber-600">
                            Hidden from the app
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500">{service.category}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(service)}
                      aria-label={`Remove ${service.name} from the home page`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}

      {rowsOf("OTHER").length > 0 && (
        <div className="rounded-lg border bg-white">
          <div className="border-b px-4 py-3">
            <h3 className="text-sm font-semibold">Other services</h3>
            <p className="mt-0.5 text-xs text-gray-500">
              These services have a category that the app home page does not
              show.
            </p>
          </div>
          <ul className="divide-y">
            {rowsOf("OTHER").map((service) => (
              <li key={service.id} className="flex items-center gap-3 px-4 py-2">
                <Thumb service={service} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{service.name}</p>
                  <p className="text-xs text-gray-500">{service.category}</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(service)}
                  aria-label={`Remove ${service.name} from the home page`}
                >
                  <X className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border bg-white">
        <div className="border-b px-4 py-3">
          <h2 className="font-semibold">Add a service to the home page</h2>
          <p className="mt-1 text-xs text-gray-500">
            A new service joins the table of its category. Drag its row to move
            it.
          </p>
        </div>

        <div className="border-b px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search services to add..."
              className="pl-9"
            />
          </div>
        </div>

        {others.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-500">
            {search
              ? "No services match your search."
              : "All services are on the home page."}
          </p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {others.map((service) => (
              <li key={service.id} className="flex items-center gap-3 px-4 py-2">
                <Thumb service={service} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{service.name}</p>
                  <p className="text-xs text-gray-500">
                    {SECTIONS.find((section) => section.value === service.category)
                      ?.title || service.category}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => add(service)}
                  disabled={rows.length >= MAX_HOME}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
