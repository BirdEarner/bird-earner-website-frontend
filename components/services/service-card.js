import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit, Trash2 } from "lucide-react";
import { loadImageURI } from "@/services/api";

export function ServiceCard({ service, onEdit, onDelete }) {
  return (
    <Card className="overflow-hidden">
      <div className="relative h-48 w-full bg-gray-100">
        {service.showOnHome && (
          <span className="absolute top-2 left-2 z-10 rounded-full bg-purple-700 px-2 py-0.5 text-xs font-medium text-white">
            Home page · {service.homeOrder}
          </span>
        )}
        {service.imageUrl ? (
          <img
            src={loadImageURI(service.imageUrl)}
            alt={service.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            No Image
          </div>
        )}
      </div>
      <CardContent className="p-4">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="mb-2 break-words">{service.name}</CardTitle>
            {!service.isActive && (
              <div className="text-xs text-amber-600 mb-1">Hidden from the app</div>
            )}
            <div className="text-sm text-gray-500 mb-2">
              Category: {service.category}
            </div>
            <div className="text-sm break-words">
              {service.description ? (
                service.description.length > 100 ? (
                  `${service.description.substring(0, 100)}...`
                ) : (
                  service.description
                )
              ) : (
                "No description"
              )}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="icon" onClick={onEdit}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="destructive" size="icon" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
