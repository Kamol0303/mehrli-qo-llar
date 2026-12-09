import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Compass, Minus, Plus, ShieldCheck } from 'lucide-react';
import { UZBEKISTAN_MAP_NODES, type PortalLang } from '../../lib/portalHomeData';
import { UZBEKISTAN_GEOJSON } from '../../data/uzbekistanBoundary';

interface UzbekistanNationalMapProps {
  className?: string;
  lang?: PortalLang;
  onNavigateToAuth: (regionId?: string) => void;
}

export default function UzbekistanNationalMap({
  className = 'w-full h-full min-h-[380px]',
  lang = 'uz',
  onNavigateToAuth,
}: UzbekistanNationalMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const geoBoundsRef = useRef<L.LatLngBounds | null>(null);
  const onNavigateRef = useRef(onNavigateToAuth);
  onNavigateRef.current = onNavigateToAuth;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Center of Uzbekistan
    const map = L.map(containerRef.current, {
      center: [41.3775, 64.5853],
      zoom: 6,
      minZoom: 5,
      maxZoom: 10,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false, // Prevent page scrolling hijacking
      doubleClickZoom: true,
      touchZoom: true,
    });

    // OpenStreetMap standard tiles (100% free, no API key required, crisp and clear)
    const tiles = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        crossOrigin: true,
      },
    );
    tiles.addTo(map);

    // Uzbekistan Red National Border outline (exact match to Google Maps national boundary)
    const geoLayer = L.geoJSON(UZBEKISTAN_GEOJSON, {
      style: {
        color: '#ea4335', // Google Maps red boundary line
        weight: 3,
        opacity: 0.95,
        fillColor: '#ea4335',
        fillOpacity: 0.04,
        lineJoin: 'round',
      },
      interactive: false,
    }).addTo(map);

    const bounds = geoLayer.getBounds();
    geoBoundsRef.current = bounds;
    map.fitBounds(bounds, {
      padding: [16, 16],
      maxZoom: 6,
    });

    // Markers layer for all 14 administrative entities of Uzbekistan
    const markersLayer = L.layerGroup().addTo(map);

    UZBEKISTAN_MAP_NODES.forEach((node) => {
      const isCap = Boolean(node.isCapital);
      const displayName =
        lang === 'ru' ? node.shortNameRu : lang === 'en' ? node.shortNameEn : node.shortName;
      const officialName =
        lang === 'ru' ? node.nameRu : lang === 'en' ? node.nameEn : node.nameUz;
      const statusText =
        lang === 'ru' ? 'Активный охват платформы' : lang === 'en' ? 'Active platform coverage' : 'Yagona qamrovda faol';

      // Google Maps style pin with distinctive teardrop point and crisp text chip
      const pinColor = isCap ? '#d93025' : '#146373';
      const labelBg = isCap ? '#0d2633' : '#ffffff';
      const labelColor = isCap ? '#ffffff' : '#0d2633';
      const labelBorder = isCap ? '#c6a15b' : '#cbd5e1';

      const markerHtml = `
        <div class="mq-nat-pin" style="display:flex;flex-direction:column;align-items:center;cursor:pointer;user-select:none;font-family:'Manrope',sans-serif;">
          <div style="width:20px;height:20px;border-radius:50% 50% 50% 0;background:${pinColor};transform:rotate(-45deg);border:2px solid #ffffff;box-shadow:0 3px 6px rgba(0,0,0,0.32);display:flex;align-items:center;justify-content:center;">
            <div style="width:6px;height:6px;background:#ffffff;border-radius:50%;"></div>
          </div>
          <div style="margin-top:2px;background:${labelBg};color:${labelColor};border:1px solid ${labelBorder};border-radius:4px;padding:1px 6px;font-size:10px;font-weight:${isCap ? '800' : '700'};box-shadow:0 2px 5px rgba(0,0,0,0.18);white-space:nowrap;letter-spacing:-0.01em;">
            ${displayName}
          </div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'mq-leaflet-region-pin',
        html: markerHtml,
        iconSize: [100, 42],
        iconAnchor: [50, 16],
      });

      const marker = L.marker([node.lat, node.lng], {
        icon,
        title: officialName,
      });

      marker.bindTooltip(
        `<div style="font-family:'Manrope',sans-serif;font-size:11px;font-weight:600;padding:2px 4px;">
          <strong>${officialName}</strong><br/>
          <span style="color:#146373;font-size:10px;">${statusText}</span>
        </div>`,
        { direction: 'top', offset: [0, -18], opacity: 0.95 }
      );

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onNavigateRef.current(node.id);
      });

      marker.addTo(markersLayer);
    });

    // Clicking anywhere on map also follows the authentication gate
    map.on('click', (e) => {
      // If click was not on a marker, give user option or route to auth
      onNavigateRef.current();
    });

    mapRef.current = map;

    // Invalidate size after layout settles
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (geoBoundsRef.current) {
        map.fitBounds(geoBoundsRef.current, { padding: [18, 18], maxZoom: 6 });
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, [lang]);

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    mapRef.current?.zoomIn();
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    mapRef.current?.zoomOut();
  };

  const handleResetBounds = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (mapRef.current && geoBoundsRef.current) {
      mapRef.current.fitBounds(geoBoundsRef.current, { padding: [18, 18], maxZoom: 6 });
    }
  };

  return (
    <div
      data-testid="uzbekistan-national-map"
      className={`relative w-full h-full overflow-hidden rounded-xl border border-[#dce4e8] bg-[#edf2f4] shadow-sm select-none ${className}`}
    >
      {/* Real Leaflet Map Container */}
      <div ref={containerRef} className="absolute inset-0 z-0 w-full h-full" />

      {/* Top Overlay Badges — flex-wrap prevents collisions on narrow mobile screens */}
      <div className="absolute left-3 right-3 top-3 z-10 pointer-events-none flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-[#dce4e8] bg-white/95 backdrop-blur-md px-3 py-2 shadow-xs">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#146373] text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-xs font-extrabold text-[#0d2633] leading-none">
              {lang === 'ru'
                ? 'Республика Узбекистан'
                : lang === 'en'
                ? 'Republic of Uzbekistan'
                : 'Özbekiston Respublikasi'}
            </span>
            <span className="text-[10px] font-medium text-[#64748b] leading-tight mt-0.5">
              {lang === 'ru'
                ? '14 административных регионов'
                : lang === 'en'
                ? '14 administrative regions'
                : '14 ta ma’muriy hudud'}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/95 backdrop-blur-md px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 shadow-xs">
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
          <span className="whitespace-nowrap">
            {lang === 'ru'
              ? 'Все 14 регионов активны'
              : lang === 'en'
              ? 'All 14 regions active'
              : 'Barcha 14 ta hudud faol'}
          </span>
        </div>
      </div>

      {/* Map Navigation Controls (+ / - / Reset) */}
      <div className="absolute right-3 bottom-3 z-10 pointer-events-auto flex flex-col rounded-lg border border-[#dce4e8] bg-white/95 backdrop-blur-md shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label={lang === 'ru' ? 'Приблизить' : lang === 'en' ? 'Zoom in' : 'Kattalashtirish'}
          title={lang === 'ru' ? 'Приблизить' : lang === 'en' ? 'Zoom in' : 'Kattalashtirish'}
          className="flex h-8 w-8 items-center justify-center text-[#0d2633] hover:bg-[#f1f5f9] border-b border-[#e2e8f0] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label={lang === 'ru' ? 'Отдалить' : lang === 'en' ? 'Zoom out' : 'Kichiklashtirish'}
          title={lang === 'ru' ? 'Отдалить' : lang === 'en' ? 'Zoom out' : 'Kichiklashtirish'}
          className="flex h-8 w-8 items-center justify-center text-[#0d2633] hover:bg-[#f1f5f9] border-b border-[#e2e8f0] transition-colors cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleResetBounds}
          aria-label={
            lang === 'ru'
              ? 'Вернуться к границам Узбекистана'
              : lang === 'en'
              ? 'Reset map view'
              : 'Özbekiston xaritasiga qaytiş'
          }
          title={
            lang === 'ru'
              ? 'Вернуться к границам Узбекистана'
              : lang === 'en'
              ? 'Reset map view'
              : 'Özbekiston xaritasiga qaytiş'
          }
          className="flex h-8 w-8 items-center justify-center text-[#146373] hover:bg-[#f1f5f9] transition-colors cursor-pointer"
        >
          <Compass className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom-Left: Subtle Nationwide Label */}
      <div className="absolute left-3 bottom-3 z-10 pointer-events-auto max-w-[calc(100%-4.25rem)] rounded-md bg-white/90 backdrop-blur-xs px-2.5 py-1 text-[10.5px] font-medium text-[#475569] border border-[#e2e8f0] shadow-xs">
        {lang === 'ru'
          ? 'Единая цифровая инфраструктура женской занятости'
          : lang === 'en'
          ? 'Unified nationwide digital employment infrastructure'
          : 'Ayollar bandligi yagona milliy raqamli infratuzilmasi'}
      </div>
    </div>
  );
}
