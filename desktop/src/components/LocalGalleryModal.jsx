import React, { useEffect, useState } from 'react';
import { X, FolderOpen, Image as ImageIcon } from 'lucide-react';

export default function LocalGalleryModal({ onSelectFile, onClose }) {
  const [folderPath, setFolderPath] = useState(() => localStorage.getItem('pulselink_local_folder') || '');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFolder = async (target) => {
    if (!window.electronAPI?.listFolderImages) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await window.electronAPI.listFolderImages(target);
      setFolderPath(res.folderPath);
      setImages(res.images || []);
      localStorage.setItem('pulselink_local_folder', res.folderPath);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadFolder(folderPath); }, []);

  const handlePickFolder = async () => {
    if (!window.electronAPI?.pickFolderImages) return;
    const res = await window.electronAPI.pickFolderImages();
    if (res) {
      setFolderPath(res.folderPath);
      setImages(res.images || []);
      localStorage.setItem('pulselink_local_folder', res.folderPath);
    }
  };

  const handleSelect = async (img) => {
    const base64 = await window.electronAPI.readFileBase64(img.path);
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    onSelectFile(new File([bytes], img.name, { type: img.mime }));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="px-5 py-4 border-b border-[#1f281a]/20 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2"><ImageIcon className="w-4 h-4 text-[#f25c3b]" /> Local Folder Images</h3>
            <p className="text-[11px] text-[#6c7065] truncate max-w-md">{folderPath || 'Pictures Folder'}</p>
          </div>
          <div className="flex items-center gap-2">
            {window.electronAPI?.pickFolderImages && (
              <button onClick={handlePickFolder} className="px-3 py-1.5 rounded-lg bg-[#f1fa9c] border border-[#1f281a] text-xs font-semibold flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5" /> Change Folder
              </button>
            )}
            <button onClick={onClose} className="text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
          </div>
        </div>

        <div className="p-4 max-h-[460px] overflow-y-auto">
          {!window.electronAPI?.listFolderImages ? (
            <div className="text-center py-10">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f25c3b] text-white text-xs font-semibold cursor-pointer">
                <FolderOpen className="w-4 h-4" /> Browse Local Images
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { onSelectFile(f); onClose(); } }} />
              </label>
            </div>
          ) : loading ? (
            <p className="text-center text-xs text-[#6c7065] py-12">Scanning folder images...</p>
          ) : images.length === 0 ? (
            <p className="text-center text-xs text-[#6c7065] py-12">No images found. Click &quot;Change Folder&quot; above.</p>
          ) : (
            <div className="grid grid-cols-4 gap-2.5">
              {images.map((img, i) => (
                <button key={i} onClick={() => handleSelect(img)} className="group relative aspect-square rounded-xl overflow-hidden border border-[#1f281a]/30 hover:border-[#f25c3b] transition" title={img.name}>
                  <img src={img.dataUrl} alt={img.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
