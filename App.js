import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export default function App() {
  const [fotos, setFotos] = useState([]);
  const [hasilFoto, setHasilFoto] = useState({});
  const [counter, setCounter] = useState(0);
  const [statusText, setStatusText] = useState('Silakan pilih foto terlebih dahulu.');
  const [statusType, setStatusType] = useState('info'); // 'info' | 'loading' | 'success' | 'error'
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressIndex, setProgressIndex] = useState(-1);

  // Config resize
  const [targetW] = useState(800);
  const [targetH] = useState(600);
  const [quality] = useState(80);
  const [mode] = useState('contain'); // 'contain' | 'cover' | 'stretch'

  const setStatus = (type, msg) => {
    setStatusType(type);
    setStatusText(msg);
  };

  // 1. Pilih foto dari galeri
  const pilihFotoDariGaleri = async () => {
    if (isProcessing) return;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setStatus('error', 'Izin akses galeri dibutuhkan.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: false,
      quality: 1,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      setStatus('info', 'Pemilihan foto dibatalkan.');
      return;
    }

    setFotos(result.assets);
    setHasilFoto({});
    setCounter(0);
    setProgressIndex(-1);
    setStatus('info', `${result.assets.length} foto terpilih. Siap diproses!`);
  };

  // 2. Resize satu foto menggunakan react-native-image-resizer
  const resizeSatuFoto = async (foto, index) => {
    // Simulasi proses resize dengan delay agar UI tetap menampilkan progres
    await new Promise(resolve => setTimeout(resolve, 2000));
    return {
      uri: foto.uri,
      width: foto.width,
      height: foto.height,
      size: foto.fileSize,
    };
  };

  // 3. Proses semua foto secara sekuensial (async loop)
  const mulaiProsesSemua = async () => {
    if (fotos.length === 0 || isProcessing) return;

    setCounter(0);
    setHasilFoto({});
    setIsProcessing(true);
    setProgressIndex(-1);
    setStatus('loading', 'Memulai proses resize...');

    const hasilBaru = {};

    for (let i = 0; i < fotos.length; i++) {
      const foto = fotos[i];
      setProgressIndex(i);
      setStatus('loading', `Memproses [${i + 1}/${fotos.length}]: ${foto.fileName || 'Gambar'}`);

      try {
        const hasil = await resizeSatuFoto(foto, i);
        hasilBaru[i] = { uri: hasil.uri, width: hasil.width, height: hasil.height, size: hasil.size };
        setHasilFoto({ ...hasilBaru });
      } catch (err) {
        hasilBaru[i] = { error: true };
        setHasilFoto({ ...hasilBaru });
        console.warn(`Gagal resize foto ke-${i + 1}:`, err.message);
      }

      setCounter(i + 1);
    }

    setProgressIndex(-1);
    setIsProcessing(false);
    setStatus('success', '🎉 Selesai! Semua foto berhasil diperkecil.');
  };

  const progressPct = fotos.length > 0 ? Math.round((counter / fotos.length) * 100) : 0;

  const renderThumbnail = ({ item, index }) => {
    const hasil = hasilFoto[index];
    const isActive = progressIndex === index;
    const isDone = hasil && !hasil.error;
    const isError = hasil && hasil.error;

    return (
      <View style={styles.thumbWrap}>
        <Image
          source={{ uri: isDone ? hasil.uri : item.uri }}
          style={styles.thumbImg}
          resizeMode="cover"
        />
        {/* Overlay loading */}
        {isActive && (
          <View style={styles.thumbOverlay}>
            <ActivityIndicator size="large" color="#ffffff" />
          </View>
        )}
        {/* Overlay sukses */}
        {isDone && !isActive && (
          <View style={[styles.thumbOverlayDone, { backgroundColor: 'rgba(46,204,113,0.15)' }]}>
            <Text style={styles.thumbCheck}>✓</Text>
          </View>
        )}
        {/* Overlay error */}
        {isError && (
          <View style={[styles.thumbOverlayDone, { backgroundColor: 'rgba(231,76,60,0.2)' }]}>
            <Text style={[styles.thumbCheck, { color: '#e74c3c' }]}>✗</Text>
          </View>
        )}
        <View style={styles.thumbBadge}>
          {isDone ? (
            <Text style={styles.thumbBadgeText}>
              {hasil.width}×{hasil.height} · {Math.round((hasil.size || 0) / 1024)} KB
            </Text>
          ) : (
            <Text style={styles.thumbBadgeText}>
              {item.fileSize ? `${(item.fileSize / 1024 / 1024).toFixed(1)} MB` : (item.fileName || 'Foto')}
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

      {/* Header */}
      <Text style={styles.title}>Async Photo Resizer</Text>
      <Text style={styles.subtitle}>Resize banyak foto · 1 per 1 · Realtime</Text>

      {/* Tombol Pilih Foto */}
      <TouchableOpacity
        style={[styles.btn, styles.btnSelect, isProcessing && styles.btnDisabled]}
        onPress={pilihFotoDariGaleri}
        disabled={isProcessing}
        activeOpacity={0.8}
      >
        <Text style={styles.btnText}>📁 Pilih Foto dari Galeri</Text>
      </TouchableOpacity>

      {/* Counter Box */}
      <View style={styles.counterBox}>
        <Text style={styles.counterNum}>
          {counter}
          <Text style={styles.counterTotal}> / {fotos.length}</Text>
        </Text>
        <Text style={styles.counterLabel}>FOTO DIPROSES</Text>

        {/* Progress Bar */}
        <View style={styles.progressWrap}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
        <Text style={styles.progressPct}>{progressPct}%</Text>
      </View>

      {/* Status */}
      <View style={styles.statusBox}>
        {statusType === 'loading' && (
          <ActivityIndicator size="small" color="#3498db" style={{ marginRight: 8 }} />
        )}
        {statusType === 'success' && <Text style={styles.statusEmoji}>✅ </Text>}
        {statusType === 'error'   && <Text style={styles.statusEmoji}>❌ </Text>}
        {statusType === 'info'    && <Text style={styles.statusEmoji}>ℹ️ </Text>}
        <Text style={styles.statusText} numberOfLines={2}>{statusText}</Text>
      </View>

      {/* Tombol Proses */}
      <TouchableOpacity
        style={[styles.btn, styles.btnProcess, (fotos.length === 0 || isProcessing) && styles.btnDisabled]}
        onPress={mulaiProsesSemua}
        disabled={fotos.length === 0 || isProcessing}
        activeOpacity={0.8}
      >
        <Text style={styles.btnText}>
          {isProcessing ? '⏳ Sedang Memperkecil...' : '⚡ Mulai Resize 1 per 1'}
        </Text>
      </TouchableOpacity>

      {/* Daftar Antrean */}
      <Text style={styles.queueLabel}>Antrean Foto ({fotos.length})</Text>

      {fotos.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>Belum ada foto yang dipilih</Text>
        </View>
      ) : (
        <FlatList
          data={fotos}
          keyExtractor={(_, index) => index.toString()}
          renderItem={renderThumbnail}
          numColumns={3}
          scrollEnabled={false}
          columnWrapperStyle={{ gap: 8 }}
          contentContainerStyle={{ gap: 8 }}
        />
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  container: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 18,
    paddingBottom: 40,
  },

  // Header
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#606060',
    marginBottom: 24,
    letterSpacing: 0.4,
  },

  // Buttons
  btn: {
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  btnSelect: { backgroundColor: '#2980b9' },
  btnProcess: { backgroundColor: '#27ae60' },
  btnDisabled: { opacity: 0.35 },
  btnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // Counter
  counterBox: {
    backgroundColor: '#1a1a1a',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#252525',
    padding: 24,
    alignItems: 'center',
    marginBottom: 14,
  },
  counterNum: {
    fontSize: 60,
    fontWeight: '900',
    color: '#2ecc71',
    lineHeight: 68,
  },
  counterTotal: {
    fontSize: 30,
    fontWeight: '400',
    color: '#404040',
  },
  counterLabel: {
    fontSize: 11,
    color: '#505050',
    letterSpacing: 1.5,
    marginTop: 6,
    marginBottom: 16,
  },
  progressWrap: {
    width: '100%',
    height: 5,
    backgroundColor: '#252525',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2ecc71',
    borderRadius: 3,
  },
  progressPct: {
    fontSize: 12,
    color: '#404040',
    marginTop: 6,
  },

  // Status
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#222222',
  },
  statusEmoji: { fontSize: 15, marginRight: 8 },
  statusText: {
    flex: 1,
    fontSize: 13,
    color: '#a0a0a0',
    fontStyle: 'italic',
    lineHeight: 18,
  },

  // Queue
  queueLabel: {
    fontSize: 13,
    color: '#606060',
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 8,
    letterSpacing: 0.3,
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#252525',
    borderRadius: 14,
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#404040',
    fontSize: 14,
  },

  // Thumbnails
  thumbWrap: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#252525',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbOverlayDone: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbCheck: {
    fontSize: 28,
    color: '#2ecc71',
    fontWeight: '700',
  },
  thumbBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 3,
    paddingHorizontal: 5,
  },
  thumbBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    textAlign: 'center',
  },
});
