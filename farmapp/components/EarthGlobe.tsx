import React, { useEffect, useRef } from "react";
import Globe from "react-globe.gl";

export default function EarthGlobe() {
  const globeRef = useRef<any>(null);

  useEffect(() => {
    if (globeRef.current) {
        globeRef.current.controls().autoRotate = true;
        globeRef.current.controls().autoRotateSpeed = 4.0;
        // Turn off zoom so it acts purely as visual animation
        globeRef.current.controls().enableZoom = false; 
        globeRef.current.controls().enablePan = false;
        globeRef.current.pointOfView({ altitude: 2.2 });
    }
  }, []);

  return (
    <div style={{ width: '450px', height: '450px', borderRadius: '50%', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Globe
          ref={globeRef}
          width={450}
          height={450}
          globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
          backgroundColor="rgba(0,0,0,0)"
          atmosphereColor="#4edea3"
          atmosphereAltitude={0.15}
        />
    </div>
  );
}
