import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useAuth } from '../../contexts/AuthContext';
import { Alert } from '../../utils/alertPolyfill';
import { getBaseUrl } from '../../constants/api';
import { COLORS } from '../../constants/colors';

function toLocalDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const TODAY = toLocalDateStr(new Date());

const STATUS_LABEL = {
  pending_payment: 'Menunggu Bayar',
  confirmed:       'Terkonfirmasi',
  playing:         'Sedang Bermain',
  completed:       'Selesai',
  cancelled:       'Dibatalkan',
  expired:         'Kedaluwarsa',
};

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function formatRupiah(amount) {
  return 'Rp ' + Number(amount || 0).toLocaleString('id-ID');
}

function buildHtml(date, summary, perCourt, bookings) {
  const perCourtRows = (perCourt || []).map(c => `
    <tr>
      <td>${c.name}</td>
      <td style="text-align:center">${c.jumlah}</td>
      <td style="text-align:right">${formatRupiah(c.pendapatan)}</td>
    </tr>`).join('');

  const bookingRows = bookings.map((b, i) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#F8FAFC'}">
      <td style="text-align:center">${i + 1}</td>
      <td>${b.customer_name ?? '-'}</td>
      <td>${b.court_name ?? '-'}</td>
      <td style="text-align:center">${b.start_time?.slice(0,5) ?? ''} – ${b.end_time?.slice(0,5) ?? ''}</td>
      <td style="text-align:center">${b.is_member ? 'Member' : 'Non-Member'}</td>
      <td style="text-align:center">${STATUS_LABEL[b.status] ?? b.status}</td>
      <td style="text-align:right">${formatRupiah(b.total_price)}</td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; font-size: 12px; color: #1e293b; padding: 32px; }
    .header { text-align: center; border-bottom: 2px solid #0284C7; padding-bottom: 12px; margin-bottom: 20px; }
    .header h1 { font-size: 20px; color: #0284C7; }
    .header p { font-size: 12px; color: #475569; margin-top: 4px; }
    .section-title { font-size: 13px; font-weight: bold; color: #0284C7; margin: 20px 0 8px; border-left: 4px solid #0284C7; padding-left: 8px; }
    .summary-grid { display: flex; gap: 16px; margin-bottom: 4px; }
    .summary-card { flex: 1; border: 1px solid #BAE6FD; border-radius: 6px; padding: 12px; background: #F0F9FF; }
    .summary-card .label { font-size: 11px; color: #475569; }
    .summary-card .value { font-size: 18px; font-weight: bold; color: #0F172A; margin-top: 4px; }
    .summary-card.revenue .value { color: #7C3AED; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { background: #0284C7; color: #fff; padding: 7px 8px; text-align: left; }
    td { padding: 6px 8px; border-bottom: 1px solid #E2E8F0; }
    .footer { margin-top: 32px; text-align: right; font-size: 10px; color: #94A3B8; }
  </style>
</head>
<body>
  <div class="header">
    <h1>GOR GSG Suka Paku Haji</h1>
    <p>Laporan Harian — ${formatDate(date)}</p>
    <p>Dicetak: ${new Date().toLocaleString('id-ID')}</p>
  </div>

  <div class="section-title">Ringkasan Hari Ini</div>
  <div class="summary-grid">
    <div class="summary-card">
      <div class="label">Total Booking</div>
      <div class="value">${summary?.total_booking ?? 0}</div>
    </div>
    <div class="summary-card">
      <div class="label">Selesai</div>
      <div class="value">${summary?.total_selesai ?? 0}</div>
    </div>
    <div class="summary-card revenue">
      <div class="label">Total Pendapatan</div>
      <div class="value">${formatRupiah(summary?.total_pendapatan)}</div>
    </div>
  </div>

  <div class="section-title">Pendapatan Per Lapangan</div>
  <table>
    <thead>
      <tr>
        <th>Lapangan</th>
        <th style="text-align:center">Jumlah Booking</th>
        <th style="text-align:right">Pendapatan</th>
      </tr>
    </thead>
    <tbody>
      ${perCourtRows || '<tr><td colspan="3" style="text-align:center;color:#9CA3AF">Tidak ada data</td></tr>'}
    </tbody>
  </table>

  <div class="section-title">Detail Transaksi</div>
  <table>
    <thead>
      <tr>
        <th style="text-align:center;width:28px">No</th>
        <th>Penyewa</th>
        <th>Lapangan</th>
        <th style="text-align:center">Jam</th>
        <th style="text-align:center">Tipe</th>
        <th style="text-align:center">Status</th>
        <th style="text-align:right">Harga</th>
      </tr>
    </thead>
    <tbody>
      ${bookingRows || '<tr><td colspan="7" style="text-align:center;color:#9CA3AF">Tidak ada transaksi</td></tr>'}
    </tbody>
  </table>

  <div class="footer">GOR GSG Suka Paku Haji — Sistem Booking Lapangan Badminton</div>
</body>
</html>`;
}

export default function AdminLaporanScreen() {
  const { token } = useAuth();
  const [date, setDate] = useState(TODAY);
  const [report, setReport] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [printing, setPrinting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [reportRes, bookingsRes] = await Promise.all([
        fetch(`${getBaseUrl()}/admin/report?date=${date}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${getBaseUrl()}/admin/bookings?date=${date}`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const reportData = await reportRes.json();
      const bookingsData = await bookingsRes.json();
      setReport(reportData);
      setBookings(Array.isArray(bookingsData) ? bookingsData : []);
    } catch {
      setReport(null);
      setBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, date]);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]));

  function changeDate(offset) {
    const d = new Date(date + 'T00:00:00');
    d.setDate(d.getDate() + offset);
    setDate(toLocalDateStr(d));
  }

  async function handlePrint() {
    if (!report) return;
    setPrinting(true);
    try {
      const html = buildHtml(date, report.summary, report.per_court, bookings);
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Laporan ${date}`,
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch (e) {
      Alert.alert('Gagal', 'Tidak dapat mencetak laporan: ' + e.message);
    } finally {
      setPrinting(false);
    }
  }

  const summary = report?.summary;

  return (
    <View style={styles.container}>
      {/* Date Navigator */}
      <View style={styles.dateRow}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setDate(TODAY)}>
          <Text style={styles.dateText}>{formatDate(date)}</Text>
          {date === TODAY && <Text style={styles.todayBadge}>Hari ini</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => changeDate(1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 60 }} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} />}
        >
          {/* Ringkasan */}
          <Text style={styles.sectionTitle}>Ringkasan</Text>
          <View style={styles.summaryRow}>
            <SummaryCard label="Total Booking" value={summary?.total_booking ?? 0} icon="receipt-outline" iconBg={COLORS.surfaceAlt} iconColor={COLORS.primary} />
            <SummaryCard label="Selesai" value={summary?.total_selesai ?? 0} icon="checkmark-done-outline" iconBg={COLORS.availableBg} iconColor={COLORS.available} />
          </View>
          <View style={styles.revenueCard}>
            <View style={[styles.revenueIcon, { backgroundColor: COLORS.availableBg }]}>
              <Ionicons name="cash-outline" size={26} color={COLORS.available} />
            </View>
            <View>
              <Text style={styles.revenueLabel}>Total Pendapatan</Text>
              <Text style={styles.revenueValue}>{formatRupiah(summary?.total_pendapatan)}</Text>
            </View>
          </View>

          {/* Per Lapangan */}
          <Text style={styles.sectionTitle}>Per Lapangan</Text>
          {(report?.per_court?.length ?? 0) === 0 ? (
            <EmptyBox text="Tidak ada data lapangan" />
          ) : (
            report.per_court.map((c, i) => (
              <View key={i} style={styles.courtRow}>
                <View style={styles.courtIcon}>
                  <Ionicons name="grid-outline" size={18} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.courtName}>{c.name}</Text>
                  <Text style={styles.courtSub}>{c.jumlah} booking</Text>
                </View>
                <Text style={styles.courtRevenue}>{formatRupiah(c.pendapatan)}</Text>
              </View>
            ))
          )}

          {/* Detail Transaksi */}
          <Text style={styles.sectionTitle}>Detail Transaksi ({bookings.length})</Text>
          {bookings.length === 0 ? (
            <EmptyBox text="Tidak ada transaksi" />
          ) : (
            bookings.map((b, i) => (
              <View key={b.id} style={styles.txCard}>
                <View style={styles.txTop}>
                  <Text style={styles.txNo}>{i + 1}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txName}>{b.customer_name}</Text>
                    <Text style={styles.txSub}>{b.court_name} · {b.start_time?.slice(0,5)}–{b.end_time?.slice(0,5)}</Text>
                  </View>
                  <Text style={styles.txPrice}>{formatRupiah(b.total_price)}</Text>
                </View>
                <View style={styles.txBottom}>
                  <Text style={styles.txStatus}>{STATUS_LABEL[b.status] ?? b.status}</Text>
                  {b.is_member ? <Text style={styles.txMember}>Member</Text> : null}
                </View>
              </View>
            ))
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* Tombol Cetak */}
      {!loading && (
        <View style={styles.printBar}>
          <TouchableOpacity
            style={[styles.printBtn, printing && styles.printBtnDisabled]}
            onPress={handlePrint}
            disabled={printing}
          >
            {printing ? (
              <ActivityIndicator size="small" color={COLORS.onPrimary} />
            ) : (
              <Ionicons name="print-outline" size={20} color={COLORS.onPrimary} />
            )}
            <Text style={styles.printBtnText}>
              {printing ? 'Menyiapkan PDF...' : 'Cetak / Simpan PDF'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function SummaryCard({ label, value, icon, iconBg, iconColor }) {
  return (
    <View style={styles.summaryCard}>
      <View style={[styles.summaryIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function EmptyBox({ text }) {
  return (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  dateRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.surface, paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  arrowBtn: { padding: 4 },
  dateText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, textAlign: 'center' },
  todayBadge: { fontSize: 11, color: COLORS.primary, textAlign: 'center', marginTop: 2 },
  scroll: { padding: 14, gap: 10, paddingBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginTop: 4 },
  summaryRow: { flexDirection: 'row', gap: 10 },
  summaryCard: {
    flex: 1, backgroundColor: COLORS.surface, borderRadius: 10, padding: 14,
    alignItems: 'center', gap: 5,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  summaryIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  summaryValue: { fontSize: 24, fontWeight: '700', color: COLORS.textPrimary },
  summaryLabel: { fontSize: 11, color: COLORS.textSecondary, textAlign: 'center' },
  revenueCard: {
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 14, flexDirection: 'row',
    alignItems: 'center', gap: 14,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  revenueIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  revenueLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 3 },
  revenueValue: { fontSize: 20, fontWeight: '700', color: COLORS.available },
  courtRow: {
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 12, flexDirection: 'row',
    alignItems: 'center', gap: 10,
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 2, elevation: 1,
  },
  courtIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  courtName: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  courtSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },
  courtRevenue: { fontSize: 13, fontWeight: '600', color: COLORS.available },
  txCard: {
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 12,
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 2, elevation: 1,
  },
  txTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  txNo: { fontSize: 12, fontWeight: '700', color: COLORS.border, width: 18, marginTop: 2 },
  txName: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  txSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  txPrice: { fontSize: 13, fontWeight: '600', color: COLORS.available },
  txBottom: { flexDirection: 'row', gap: 8, marginTop: 6, paddingLeft: 28 },
  txStatus: { fontSize: 11, color: COLORS.textSecondary, backgroundColor: COLORS.surfaceAlt, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  txMember: { fontSize: 11, color: COLORS.primary, backgroundColor: COLORS.surfaceAlt, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  emptyBox: { backgroundColor: COLORS.surface, borderRadius: 10, padding: 20, alignItems: 'center' },
  emptyText: { color: COLORS.textMuted, fontSize: 13 },
  printBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.surface, padding: 12, borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  printBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.primary, borderRadius: 10, padding: 14, gap: 8,
  },
  printBtnDisabled: { opacity: 0.6 },
  printBtnText: { color: COLORS.onPrimary, fontSize: 15, fontWeight: '600' },
});
