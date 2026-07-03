import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { getStoredIp, setServerIp, getBaseUrl } from '../../utils/serverConfig';
import { Alert } from '../../utils/alertPolyfill';
import { COLORS } from '../../constants/colors';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Settings modal
  const [settingsModal, setSettingsModal] = useState(false);
  const [ipInput, setIpInput] = useState('');
  const [savingIp, setSavingIp] = useState(false);

  async function openSettings() {
    const stored = await getStoredIp();
    setIpInput(stored);
    setSettingsModal(true);
  }

  async function handleSaveIp() {
    const ip = ipInput.trim();
    if (!ip) {
      Alert.alert('Error', 'IP tidak boleh kosong');
      return;
    }
    // Basic IP validation: x.x.x.x
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipRegex.test(ip)) {
      Alert.alert('Format Salah', 'Masukkan IP yang valid, contoh: 192.168.1.100');
      return;
    }
    setSavingIp(true);
    await setServerIp(ip);
    setSavingIp(false);
    setSettingsModal(false);
    Alert.alert('Tersimpan', `Server URL diubah ke:\n${getBaseUrl()}`);
  }

  async function handleLogin() {
    if (!email.trim() || !password.trim()) return Alert.alert('Error', 'Email dan password wajib diisi');
    setLoading(true);
    try {
      const data = await api.post('/auth/login', { email, password }, false);
      await login(data.user, data.token);
    } catch (err) {
      console.log('Login error:', err.message);
      Alert.alert('Login Gagal', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Settings Button */}
        <TouchableOpacity style={styles.settingsBtn} onPress={openSettings}>
          <Ionicons name="settings-outline" size={22} color={COLORS.textMuted} />
        </TouchableOpacity>

        <Text style={styles.logo}>GSG SUKA</Text>
        <Text style={styles.subtitle}>Suka Paku Haji</Text>
        <Text style={styles.title}>Masuk</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={COLORS.placeholder}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <View style={styles.inputWrap}>
          <TextInput
            style={styles.inputInner}
            placeholder="Password"
            placeholderTextColor={COLORS.placeholder}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eyeBtn}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.placeholder} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.btn} onPress={handleLogin} disabled={loading}>
          <Text style={styles.btnText}>{loading ? 'Memuat...' : 'Masuk'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.link}>Belum punya akun? <Text style={styles.linkBold}>Daftar</Text></Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Settings Modal */}
      <Modal visible={settingsModal} animationType="slide" transparent>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Pengaturan Server</Text>
                <TouchableOpacity onPress={() => setSettingsModal(false)}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>IP Address Server</Text>
              <View style={styles.ipInputRow}>
                <Text style={styles.ipPrefix}>http://</Text>
                <TextInput
                  style={styles.ipInput}
                  value={ipInput}
                  onChangeText={setIpInput}
                  placeholder="192.168.1.100"
                  placeholderTextColor={COLORS.placeholder}
                  keyboardType="numeric"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text style={styles.ipSuffix}>:5000/api</Text>
              </View>

              <Text style={styles.previewLabel}>
                URL aktif: <Text style={styles.previewUrl}>{`http://${ipInput || '...'  }:5000/api`}</Text>
              </Text>

              <TouchableOpacity
                style={[styles.saveBtn, savingIp && { opacity: 0.7 }]}
                onPress={handleSaveIp}
                disabled={savingIp}
              >
                <Text style={styles.saveBtnText}>{savingIp ? 'Menyimpan...' : 'Simpan'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, backgroundColor: COLORS.background },
  settingsBtn: { position: 'absolute', top: 48, right: 16, padding: 8 },
  logo: { fontSize: 36, fontWeight: 'bold', color: COLORS.primary, textAlign: 'center' },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 32 },
  title: { fontSize: 22, fontWeight: '600', marginBottom: 20, color: COLORS.textPrimary },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 8,
    padding: 12, marginBottom: 12, fontSize: 15, backgroundColor: COLORS.surface, color: COLORS.textPrimary,
  },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 8,
    backgroundColor: COLORS.surface, marginBottom: 12,
  },
  inputInner: { flex: 1, padding: 12, fontSize: 15, color: COLORS.textPrimary },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 12 },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 8,
    padding: 14, alignItems: 'center', marginTop: 4, marginBottom: 16,
  },
  btnText: { color: COLORS.onPrimary, fontWeight: '600', fontSize: 15 },
  link: { textAlign: 'center', color: COLORS.textSecondary, fontSize: 14 },
  linkBold: { color: COLORS.primary, fontWeight: '600' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20, gap: 14,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },

  fieldLabel: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary },
  ipInputRow: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 8,
    backgroundColor: COLORS.surface, overflow: 'hidden',
  },
  ipPrefix: { fontSize: 13, color: COLORS.textMuted, paddingHorizontal: 10, paddingVertical: 11, backgroundColor: COLORS.surfaceAlt },
  ipInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary, paddingVertical: 11, paddingHorizontal: 4 },
  ipSuffix: { fontSize: 13, color: COLORS.textMuted, paddingHorizontal: 10, paddingVertical: 11, backgroundColor: COLORS.surfaceAlt },

  previewLabel: { fontSize: 12, color: COLORS.textMuted },
  previewUrl: { color: COLORS.primary, fontWeight: '500' },

  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: 10, padding: 14, alignItems: 'center',
  },
  saveBtnText: { color: COLORS.onPrimary, fontWeight: '600', fontSize: 15 },
});
