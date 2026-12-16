import { useState, useRef } from 'react';
import { AttributionControl, MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import mapPreview from '../../../assets/burgas-map.webp';

// City-level location for Burgas, Bulgaria
const LOCATION = {
  lat: 42.50,
  lng: 27.47,
};

const cartoBasemapKey = import.meta.env.VITE_CARTO_BASEMAP_KEY?.trim() ?? '';

// Custom marker icon
const customIcon = L.divIcon({
  className: 'custom-marker',
  html: `
    <div class="marker-container">
      <div class="marker-pulse"></div>
      <div class="marker-pulse delay-1"></div>
      <div class="marker-pulse delay-2"></div>
      <div class="marker-dot"></div>
    </div>
  `,
  iconSize: [60, 60],
  iconAnchor: [30, 30],
});

export function InteractiveMap({ active = true, onUnavailable }: { active?: boolean; onUnavailable: () => void }) {
  const [tilesReady, setTilesReady] = useState(false);
  const hasLoadedTile = useRef(false);

  return (
    <div data-animating={active} className="portfolio-map-interactive relative w-full h-full min-h-[160px] rounded-xl overflow-hidden">
      {/* Preserve the local preview while remote tiles load or fail. */}
      {!tilesReady && <img src={mapPreview} width={525} height={300} alt="" className="portfolio-map-fallback absolute inset-0 h-full w-full object-cover" />}

      {/* Leaflet Map */}
      <MapContainer
        center={[LOCATION.lat, LOCATION.lng]}
        zoom={11}
        className="w-full h-full"
        zoomControl={true}
        attributionControl={false}
        scrollWheelZoom={false}
        dragging={true}
        doubleClickZoom={true}
      >
        <TileLayer
          url={`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(cartoBasemapKey)}`}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, &copy; <a href="https://carto.com/attribution/">CARTO</a>'
          maxZoom={20}
          keepBuffer={1}
          updateWhenIdle={true}
          updateWhenZooming={false}
          eventHandlers={{
            tileloadstart: event => {
              // Reserve the tile's intrinsic size as well as Leaflet's CSS size.
              const size = (event.target as L.TileLayer).getTileSize();
              event.tile.width = size.x;
              event.tile.height = size.y;
            },
            tileload: () => { hasLoadedTile.current = true; },
            load: () => {
              if (hasLoadedTile.current) setTilesReady(true);
              else onUnavailable();
            },
          }}
        />
        <AttributionControl position="topright" prefix={false} />
        <Marker position={[LOCATION.lat, LOCATION.lng]} icon={customIcon} interactive={false} keyboard={false} />
      </MapContainer>

    </div>
  );
}
