import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { RouteItem } from '../types';

interface CorridorMapProps {
  routes: RouteItem[];
  selectedRouteId?: number | null;
  heightClass?: string;
}

const ROUTE_COLORS = ['#059669', '#2563eb', '#d97706', '#7c3aed', '#e11d48'];

export const CorridorMap: React.FC<CorridorMapProps> = ({
  routes,
  selectedRouteId = null,
  heightClass = 'h-64',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [6.572, 3.336],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const visibleRoutes = selectedRouteId
      ? routes.filter((r) => r.id === selectedRouteId)
      : routes;

    const allBounds: [number, number][] = [];

    visibleRoutes.forEach((route, idx) => {
      const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
      const latlngs: [number, number][] = route.stops.map((s) => [s.lat, s.lng]);

      if (latlngs.length > 1) {
        L.polyline(latlngs, {
          color,
          weight: 4,
          opacity: 0.85,
          dashArray: route.trip_status.includes('Active') ? undefined : '6, 6',
        }).addTo(group);
      }

      route.stops.forEach((stop) => {
        allBounds.push([stop.lat, stop.lng]);
        const isPassed =
          route.trip_status.includes('Active') && stop.stop_order < route.current_stop_order;
        const isCurrent =
          route.trip_status.includes('Active') && stop.stop_order === route.current_stop_order;

        const stopIcon = L.divIcon({
          className: '',
          html: `<div style="
            width: 24px; height: 24px; border-radius: 9999px;
            background: ${isCurrent ? '#f59e0b' : isPassed ? '#10b981' : '#ffffff'};
            color: ${isCurrent || isPassed ? '#ffffff' : '#1e293b'};
            border: 2.5px solid ${color};
            font-size: 11px; font-weight: 700;
            display: flex; align-items: center; justify-content: center;
            box-shadow: 0 2px 6px rgba(0,0,0,0.22);
          ">${stop.stop_order}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        L.marker([stop.lat, stop.lng], { icon: stopIcon })
          .bindPopup(
            `<div style="font-size:12px;">
              <strong>Stop ${stop.stop_order}: ${stop.name}</strong><br/>
              <span style="color:#64748b">${stop.landmark}</span><br/>
              <span>AM: ${stop.am_time} | PM: ${stop.pm_time}</span>
            </div>`
          )
          .addTo(group);
      });

      // Live Bus Marker
      if (route.live_lat && route.live_lng) {
        allBounds.push([route.live_lat, route.live_lng]);
        const isActive = route.trip_status.includes('Active');
        const busIcon = L.divIcon({
          className: '',
          html: `<div style="
            padding: 3px 8px; border-radius: 9999px;
            background: ${isActive ? '#059669' : '#334155'};
            color: white; font-size: 11px; font-weight: 800;
            white-space: nowrap;
            border: 2px solid #ffffff;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            display: inline-flex; align-items: center; gap: 4px;
          ">🚌 ${route.bus_code || route.code}</div>`,
          iconSize: [96, 26],
          iconAnchor: [48, 13],
        });

        L.marker([route.live_lat, route.live_lng], { icon: busIcon, zIndexOffset: 500 })
          .bindPopup(
            `<div style="font-size:12px;">
              <strong>${route.bus_code || 'Unassigned Bus'} (${route.code})</strong><br/>
              Driver: ${route.driver_name || 'Unassigned'}<br/>
              Status: <strong>${route.trip_status}</strong><br/>
              Delay: +${route.active_delay_mins}m | Updated: ${route.last_updated || 'N/A'}
            </div>`
          )
          .addTo(group);
      }
    });

    if (allBounds.length > 1) {
      map.fitBounds(allBounds, { padding: [28, 28], maxZoom: 14 });
    } else if (allBounds.length === 1) {
      map.setView(allBounds[0], 14);
    }
  }, [routes, selectedRouteId]);

  return (
    <div className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 shadow-xs relative bg-slate-100`}>
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};
