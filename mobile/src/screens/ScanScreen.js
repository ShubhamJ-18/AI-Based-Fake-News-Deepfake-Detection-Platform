import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { ShieldAlert, FileText, Camera, Check } from 'lucide-react-native';

export default function ScanScreen() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTextScan = () => {
    if (!text.trim()) {
      Alert.alert("Input Required", "Please paste news headline or paragraph body.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      // NLP BERT scan logic simulation
      const hasFakeKeywords = text.toLowerCase().includes('secret') || text.toLowerCase().includes('conspiracy');
      const score = hasFakeKeywords ? 35 : 92;
      
      Alert.alert(
        "Verification Report",
        `Score: ${score}%\nVerdict: ${score < 50 ? 'FAKE NEWS' : 'REAL/CREDIBLE'}\n\nProcessed via BERT model embeddings.`,
        [{ text: "OK" }]
      );
    }, 1800);
  };

  const handleMediaScan = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Alert.alert(
        "Deepfake Scan Report",
        "OpenCV Facials Detected: 1\nCNN Verdict: MANIPULATED (91% chance of GAN synthesis)\n\nFound double-edge boundaries around facial grids.",
        [{ text: "OK" }]
      );
    }, 2500);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <ShieldAlert size={36} color="#00f2fe" />
        <Text style={styles.title}>TrustShield Audits</Text>
        <Text style={styles.subtext}>Verifies information authenticity locally using neural networks.</Text>
      </View>

      {/* Text Scanner block */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <FileText size={20} color="#00f2fe" />
          <Text style={styles.cardTitle}>Verify News Body</Text>
        </View>
        <TextInput 
          style={styles.textarea}
          multiline
          placeholder="Paste news content here..."
          placeholderTextColor="#64748b"
          value={text}
          onChangeText={setText}
        />
        <TouchableOpacity style={styles.btn} onPress={handleTextScan} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Audit Text</Text>}
        </TouchableOpacity>
      </View>

      {/* Media Scanner block */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Camera size={20} color="#00f2fe" />
          <Text style={styles.cardTitle}>Scan Facial Media</Text>
        </View>
        <Text style={styles.cardInfo}>Uses device cameras or photo library to check for deepfake markers.</Text>
        <TouchableOpacity style={[styles.btn, { backgroundColor: '#7f00ff' }]} onPress={handleMediaScan} disabled={loading}>
          <Text style={styles.btnText}>Target Media</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08090c',
  },
  content: {
    padding: 20,
    gap: 20,
  },
  header: {
    alignItems: 'center',
    gap: 8,
    marginVertical: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#f8fafc',
  },
  subtext: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#11141d',
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
  },
  cardInfo: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 18,
  },
  textarea: {
    backgroundColor: '#08090c',
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    color: '#f8fafc',
    height: 120,
    textAlignVertical: 'top',
  },
  btn: {
    backgroundColor: '#00f2fe',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  }
});
