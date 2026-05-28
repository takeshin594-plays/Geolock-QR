import React, { useState, useRef, useEffect } from 'react';
import jsQR from 'jsqr';

const App = () => {
  const [productId, setProductId] = useState('');
  const [status, setStatus] = useState('Waiting for QR Scan...');
  const [locationStatus, setLocationStatus] = useState('Checking location...');
  const [currentLocation, setCurrentLocation] = useState({ lat: 0, lng: 0 });
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Define a dummy product location (you can replace this with dynamic data)
  const productLocation = { lat: 51.5074, lng: -0.1278 }; // Example: London coordinates

  useEffect(() => {
    if (scanning) {
      startScanning();
    }
    return () => {
      stopScanning();
    };
  }, [scanning]);

  const startScanning = () => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then((stream) => {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        requestAnimationFrame(scanQRCode);
      })
      .catch(err => {
        alert('Error accessing camera: ' + err);
      });
  };

  const stopScanning = () => {
    const stream = videoRef.current.srcObject;
    const tracks = stream.getTracks();
    tracks.forEach(track => track.stop());
  };

  const scanQRCode = () => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    const width = videoRef.current.videoWidth;
    const height = videoRef.current.videoHeight;

    canvas.width = width;
    canvas.height = height;
    context.drawImage(videoRef.current, 0, 0, width, height);

    const imageData = context.getImageData(0, 0, width, height);
    const code = jsQR(imageData.data, width, height, { inversionAttempts: 'dontInvert' });

    if (code) {
      setProductId(code.data);
      setStatus('QR Code Scanned');
      setScanning(false); // Stop scanning after QR code is scanned
      checkLocation();
    } else {
      requestAnimationFrame(scanQRCode); // Continue scanning if no QR code found
    }
  };

  const checkLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setCurrentLocation({ lat, lng });
        updateLocationStatus(lat, lng);
      });
    } else {
      alert('Geolocation not supported');
    }
  };

  const updateLocationStatus = (lat, lng) => {
    const distance = getDistance(lat, lng, productLocation.lat, productLocation.lng);
    if (distance < 0.05) {
      setLocationStatus('You are within 50 meters of the product!');
    } else {
      setLocationStatus('You are too far from the product!');
    }
  };

  const getDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Radius of the Earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLng = deg2rad(lng2 - lng1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  };

  const deg2rad = (deg) => {
    return deg * (Math.PI / 180);
  };

  const startStopScanning = () => {
    setScanning(!scanning);
    if (!scanning) {
      setStatus('Scanning QR code...');
    } else {
      setStatus('Scanning stopped.');
    }
  };

  return (
    <div>
      <h1>GeoLocked QR Code</h1>
      <button onClick={startStopScanning}>
        {scanning ? 'Stop Scanning' : 'Start Scanning'}
      </button>
      <div>
        <video ref={videoRef} width="300" height="200" style={{ border: '1px solid black' }}></video>
        <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
      </div>
      <p>{status}</p>
      <p>Product ID: {productId}</p>
      <p>{locationStatus}</p>
    </div>
  );
};

export default App;
