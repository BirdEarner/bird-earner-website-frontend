"use client";

import { Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadImageURI } from "@/services/api";

// Table view of the master service list, for quick scanning and quick edits.
export function ServiceTable({ services, onEdit, onDelete }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <th className="hidden px-3 py-3 font-medium sm:table-cell">Image</th>
            <th className="px-3 py-3 font-medium">Service</th>
            <th className="hidden px-3 py-3 font-medium sm:table-cell">Category</th>
            <th className="hidden px-3 py-3 font-medium sm:table-cell">Home page</th>
            <th className="hidden px-3 py-3 font-medium md:table-cell">Status</th>
            <th className="px-3 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {services.map((service) => (
            <tr key={service.id} className="hover:bg-gray-50">
              <td className="hidden px-3 py-3 sm:table-cell">
                <div className="h-12 w-12 overflow-hidden rounded-md border bg-gray-100">
                  {service.imageUrl ? (
                    <img
                      src={loadImageURI(service.imageUrl)}
                      alt={service.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-400">
                      No image
                    </div>
                  )}
                </div>
              </td>
              <td className="max-w-[9rem] px-3 py-3 sm:max-w-xs">
                <p className="truncate font-medium text-gray-900">
                  {service.name}
                </p>
                {service.description && (
                  <p className="truncate text-xs text-gray-500">
                    {service.description}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-500 sm:hidden">
                  {service.category === "FREELANCE"
                    ? "Freelance"
                    : service.category === "HOUSEHOLD"
                    ? "Household"
                    : service.category}
                  {" · "}
                  {service.showOnHome
                    ? `Home page ${service.homeOrder}`
                    : "Not on home page"}
                </p>
              </td>
              <td className="hidden whitespace-nowrap px-3 py-3 text-gray-600 sm:table-cell">
                {service.category === "FREELANCE"
                  ? "Freelance"
                  : service.category === "HOUSEHOLD"
                  ? "Household"
                  : service.category}
              </td>
              <td className="hidden whitespace-nowrap px-3 py-3 sm:table-cell">
                {service.showOnHome ? (
                  <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                    Position {service.homeOrder}
                  </span>
                ) : (
                  <span className="text-xs text-gray-400">Not shown</span>
                )}
              </td>
              <td className="hidden whitespace-nowrap px-3 py-3 md:table-cell">
                {service.isActive ? (
                  <span className="text-xs text-emerald-600">Visible</span>
                ) : (
                  <span className="text-xs text-amber-600">Hidden</span>
                )}
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="icon" onClick={onEdit}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="destructive" size="icon" onClick={onDelete}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
