import { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Linking, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../constants/colors';
import { api } from '../../services/api';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [info, setInfo] = useState(null);

  useFocusEffect(useCallback(() => {
    api.get('/gor-profile', false).then(setInfo).catch(() => {});
  }, []));

  if (!info) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.headerTitle}>{info.name}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Tentang Kami</Text>
        <Text style={styles.desc}>{info.description}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Kontak & Info</Text>
        <InfoRow icon="time" text={info.hours} />
        <TouchableOpacity onPress={() => Linking.openURL(`tel:${info.phone}`)}>
          <InfoRow icon="call" text={info.phone} highlight />
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Lokasi</Text>
        <InfoRow icon="location" text={info.address} />
        <TouchableOpacity style={styles.mapsBtn} onPress={() => Linking.openURL(info.maps_url)}>
          <Ionicons name="map" size={16} color={COLORS.onPrimary} />
          <Text style={styles.mapsBtnText}>Buka di Google Maps</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function InfoRow({ icon, text, highlight }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color={COLORS.primary} style={{ marginRight: 8 }} />
      <Text style={[styles.infoText, highlight && { color: COLORS.primary }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.primary, padding: 24 },
  headerTitle: { color: COLORS.onPrimary, fontSize: 20, fontWeight: 'bold' },
  card: { backgroundColor: COLORS.surface, margin: 12, borderRadius: 10, padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 10 },
  desc: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  infoText: { fontSize: 14, color: COLORS.textSecondary, flex: 1 },
  mapsBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary,
    borderRadius: 6, padding: 10, marginTop: 8, gap: 6,
  },
  mapsBtnText: { color: COLORS.onPrimary, fontSize: 14, fontWeight: '500' },
});
