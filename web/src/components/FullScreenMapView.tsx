import React from 'react';

export const FullScreenMapView: React.FC = () => {
  return (
    <div className="w-full h-[calc(100dvh-4.25rem)] bg-[#050E1D] overflow-hidden">
      <iframe
        src="/map.html"
        title="خريطة رادار طقس اليمن"
        className="w-full h-full border-0 block"
        allow="geolocation"
      />
    </div>
  );
};
