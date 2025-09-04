import React, { useEffect, useRef } from 'react';

export default function GoogleDrivePicker({ onFilePicked, onError, allowedTypes, maxSize }) {
  const pickerApiLoaded = useRef(false);
  const oauthToken = useRef(null);

  const CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com';
  const API_KEY = 'YOUR_GOOGLE_API_KEY';
  const SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
  const DISCOVERY_DOCS = [
    'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest',
  ];

  useEffect(() => {
    const loadScript = (src) => {
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = reject;
        document.body.appendChild(script);
      });
    };
    if (!window.gapi) {
      loadScript('https://apis.google.com/js/api.js')
        .then(() => {
          window.gapi.load('client:auth2:picker', () => {
            pickerApiLoaded.current = true;
          });
        })
        .catch(() => onError('Failed to load Google API.'));
    } else {
      window.gapi.load('client:auth2:picker', () => {
        pickerApiLoaded.current = true;
      });
    }
  }, []);

  const openPicker = () => {
    if (!pickerApiLoaded.current) {
      onError('Google API not loaded yet.');
      return;
    }
    window.gapi.auth2.init({
      client_id: CLIENT_ID,
      scope: SCOPE,
    }).then(() => {
      const authInstance = window.gapi.auth2.getAuthInstance();
      authInstance.signIn().then((googleUser) => {
        oauthToken.current = googleUser.getAuthResponse().access_token;
        createPicker();
      }).catch(() => onError('Google authentication failed.'));
    }).catch(() => onError('Failed to initialize Google Auth.'));
  };

  const createPicker = () => {
    if (!window.google || !window.google.picker) {
      onError('Google Picker API not loaded.');
      return;
    }
    const view = new window.google.picker.DocsView()
      .setIncludeFolders(false)
      .setMimeTypes(allowedTypes.join(','));
    const picker = new window.google.picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(oauthToken.current)
      .setDeveloperKey(API_KEY)
      .setCallback(pickerCallback)
      .build();
    picker.setVisible(true);
  };

  // Handle file selection
  const pickerCallback = (data) => {
    if (data.action === window.google.picker.Action.PICKED) {
      const doc = data.docs[0];
      const { name, mimeType, sizeBytes, id } = doc;
      if (!allowedTypes.includes(mimeType)) {
        onError('Selected file type is not allowed.');
        return;
      }
      if (sizeBytes > maxSize) {
        onError('Selected file is too large.');
        return;
      }
      // Function to fetch file content
      const getFileContent = async () => {
        try {
          const res = await window.gapi.client.drive.files.get({
            fileId: id,
            alt: 'media',
          });
          return res.body;
        } catch (err) {
          throw new Error('Failed to download file from Google Drive.');
        }
      };
      onFilePicked({ name, mimeType, size: sizeBytes, getFileContent });
    } else if (data.action === window.google.picker.Action.CANCEL) {
      onError('File selection cancelled.');
    }
  };

  // Expose openPicker to parent via ref
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.__openGoogleDrivePicker = openPicker;
    }
    // Cleanup
    return () => {
      if (window.__openGoogleDrivePicker) delete window.__openGoogleDrivePicker;
    };
    // eslint-disable-next-line
  }, [pickerApiLoaded.current]);

  return null; // No UI, just logic
}
