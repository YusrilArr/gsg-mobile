import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { COLORS } from '../../constants/colors';

const PAYMENT_METHODS = [
  { id: 'credit_card', label: 'Kartu Kredit / Debit', icon: 'card-outline', desc: 'Visa, Mastercard, JCB' },
  { id: 'bank_transfer', label: 'Transfer Bank', icon: 'business-outline', desc: 'BCA, Mandiri, BNI, BRI' },
  { id: 'qris', label: 'QRIS', icon: 'qr-code-outline', desc: 'GoPay, OVO, Dana, ShopeePay' },
];

export default function PaymentScreen({ route, navigation }) {
  const { bookingId, totalPrice, court, date, startTime, endTime } = route.params;
  const [selectedMethod, setSelectedMethod] = useState('bank_transfer');
  const [status, setStatus] = useState('select'); // select | processing | success | failed

  async function handlePay() {
    setStatus('processing');
    try {
      await api.post('/payments/simulate', { booking_id: bookingId });
      setStatus('success');
    } catch (err) {
      setStatus('failed');
    }
  }

  if (status === 'processing') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.processingText}>Memproses pembayaran...</Text>
        <Text style={styles.processingSubtext}>Mohon tunggu sebentar</Text>
      </View>
    );
  }

  if (status === 'success') {
    return <SuccessScreen court={court} date={date} startTime={startTime} endTime={endTime} totalPrice={totalPrice} navigation={navigation} />;
  }

  if (status === 'failed') {
    return (
      <View style={styles.centered}>
        <Ionicons name="close-circle" size={80} color={COLORS.cancelled} />
        <Text style={styles.resultTitle}>Pembayaran Gagal</Text>
        <Text style={styles.resultSubtitle}>Terjadi kesalahan saat memproses pembayaran.</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => setStatus('select')}>
          <Text style={styles.primaryBtnText}>Coba Lagi</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostBtn} onPress={() => navigation.popToTop()}>
          <Text style={styles.ghostBtnText}>Kembali ke Jadwal</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // status === 'select'
  const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <ScrollView style={styles.bg} contentContainerStyle={styles.scroll}>
      {/* Ringkasan Pembayaran */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Ringkasan Pesanan</Text>
        <InfoRow label="Lapangan" value={court?.name || '-'} />
        <InfoRow label="Tanggal" value={formattedDate} />
        <InfoRow label="Waktu" value={`${startTime} – ${endTime}`} />
        <View style={styles.divider} />
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Pembayaran</Text>
          <Text style={styles.totalValue}>Rp {Number(totalPrice).toLocaleString('id-ID')}</Text>
        </View>
      </View>

      {/* Pilih Metode */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Metode Pembayaran</Text>
        {PAYMENT_METHODS.map(method => (
          <TouchableOpacity
            key={method.id}
            style={[styles.methodItem, selectedMethod === method.id && styles.methodItemActive]}
            onPress={() => setSelectedMethod(method.id)}
          >
            <Ionicons
              name={method.icon}
              size={24}
              color={selectedMethod === method.id ? COLORS.primary : COLORS.textSecondary}
            />
            <View style={styles.methodInfo}>
              <Text style={[styles.methodLabel, selectedMethod === method.id && styles.methodLabelActive]}>
                {method.label}
              </Text>
              <Text style={styles.methodDesc}>{method.desc}</Text>
            </View>
            <Ionicons
              name={selectedMethod === method.id ? 'radio-button-on' : 'radio-button-off'}
              size={20}
              color={selectedMethod === method.id ? COLORS.primary : COLORS.border}
            />
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.note}>
        Slot akan terkunci. Selesaikan pembayaran sebelum 15 menit.
      </Text>

      <TouchableOpacity style={styles.payBtn} onPress={handlePay}>
        <Ionicons name="lock-closed-outline" size={18} color={COLORS.onPrimary} style={{ marginRight: 8 }} />
        <Text style={styles.payBtnText}>Bayar Sekarang</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.ghostBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.ghostBtnText}>Batalkan</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function SuccessScreen({ court, date, startTime, endTime, totalPrice, navigation }) {
  const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <ScrollView style={styles.bg} contentContainerStyle={styles.successScroll}>
      <View style={styles.successHeader}>
        <Ionicons name="checkmark-circle" size={80} color={COLORS.available} />
        <Text style={styles.resultTitle}>Reservasi Berhasil!</Text>
        <Text style={styles.resultSubtitle}>
          Pembayaran diterima. Tunjukkan konfirmasi ini saat tiba di GOR.
        </Text>
      </View>

      <View style={styles.card}>
        <InfoRow label="Lapangan" value={court?.name || '-'} />
        <InfoRow label="Tanggal" value={formattedDate} />
        <InfoRow label="Waktu" value={`${startTime} – ${endTime}`} />
        <View style={styles.divider} />
        <InfoRow label="Total Dibayar" value={`Rp ${Number(totalPrice).toLocaleString('id-ID')}`} bold />
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('Booking Saya')}>
        <Text style={styles.primaryBtnText}>Lihat Booking Saya</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.ghostBtn} onPress={() => navigation.popToTop()}>
        <Text style={styles.ghostBtnText}>Kembali ke Jadwal</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function InfoRow({ label, value, bold }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, bold && styles.infoValueBold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  successScroll: {
    padding: 16, paddingBottom: 40,
  },
  successHeader: {
    alignItems: 'center', marginBottom: 16, paddingTop: 16,
  },
  centered: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    padding: 24, backgroundColor: COLORS.background,
  },
  card: {
    backgroundColor: COLORS.surface, borderRadius: 12, padding: 16,
    marginBottom: 12, elevation: 1,
    shadowColor: COLORS.black, shadowOpacity: 0.05, shadowRadius: 3,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 14 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  infoLabel: { fontSize: 14, color: COLORS.textSecondary },
  infoValue: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
  infoValueBold: { fontWeight: '700', color: COLORS.primary, fontSize: 15 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  totalValue: { fontSize: 17, fontWeight: '700', color: COLORS.primary },
  methodItem: {
    flexDirection: 'row', alignItems: 'center', padding: 12,
    borderRadius: 8, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 10,
  },
  methodItemActive: { borderColor: COLORS.primary, backgroundColor: COLORS.background },
  methodInfo: { flex: 1, marginLeft: 12 },
  methodLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  methodLabelActive: { color: COLORS.primary },
  methodDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  note: { fontSize: 12, color: COLORS.textMuted, textAlign: 'center', marginBottom: 16 },
  payBtn: {
    backgroundColor: COLORS.primary, borderRadius: 10,
    paddingVertical: 15, alignItems: 'center',
    flexDirection: 'row', justifyContent: 'center', marginBottom: 12,
  },
  payBtnText: { color: COLORS.onPrimary, fontWeight: '700', fontSize: 16 },
  primaryBtn: {
    backgroundColor: COLORS.primary, borderRadius: 8,
    paddingVertical: 14, width: '100%', alignItems: 'center', marginBottom: 12,
  },
  primaryBtnText: { color: COLORS.onPrimary, fontWeight: '600', fontSize: 15 },
  ghostBtn: { paddingVertical: 12, width: '100%', alignItems: 'center' },
  ghostBtnText: { color: COLORS.textSecondary, fontSize: 14 },
  processingText: { marginTop: 16, fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  processingSubtext: { marginTop: 6, fontSize: 13, color: COLORS.textSecondary },
  resultTitle: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary, marginTop: 16, marginBottom: 8, textAlign: 'center' },
  resultSubtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
});
