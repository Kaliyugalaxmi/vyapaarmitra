
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';

import { File } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';
import { useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

const API_URL = 'http://10.50.246.109:8000';

const BLUE = '#002970';
const CYAN = '#00BAF2';
const BG = '#F4F7FB';

type Message = {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  time: string;
};

type Customer = {
  customer_id: number;
  name: string;
};

type Preview = {
  intent: string;
  customer?: Customer;
  customer_name?: string | null;
  amount?: number | string | null;
  requires_confirmation?: boolean;
  can_add_customer?: boolean;
  message?: string;
  customer_match?: {
    status?: string;
    customers?: Customer[];
  };
};

export default function VoiceScreen() {

  const recorder = useAudioRecorder(
    RecordingPresets.HIGH_QUALITY
  );

  const recorderState = useAudioRecorderState(recorder);

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addingCustomer, setAddingCustomer] = useState(false);

  const [pendingPreview, setPendingPreview] =
    useState<Preview | null>(null);

  // Customer creation state.
  const [newCustomerName, setNewCustomerName] = useState('');
  const [originalTransactionText, setOriginalTransactionText] =
    useState<string | null>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'assistant',
      text:
        "Hello! I'm your VyapaarMitra assistant. Tell me about a customer credit or payment, and I'll prepare it for your confirmation.",
      time: 'Now',
    },
  ]);

  // --------------------------------
  // ADD CHAT MESSAGE
  // --------------------------------

  const addMessage = (
    sender: 'user' | 'assistant',
    text: string
  ) => {

    setMessages(previous => [
      ...previous,
      {
        id: `${Date.now()}-${Math.random()}`,
        sender,
        text,
        time: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    ]);
  };

  // --------------------------------
  // PROCESS TEXT THROUGH BACKEND
  // --------------------------------

  const processText = async (text: string) => {

    const cleanText = text.trim();

    if (!cleanText) return;

    setPendingPreview(null);
    setNewCustomerName('');
    setOriginalTransactionText(null);
    setLoading(true);

    try {

      const response = await fetch(
        `${API_URL}/ledger/preview`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: cleanText,
          }),
        }
      );

      const data: Preview = await response.json();

      if (!response.ok) {
        throw new Error(
          (data as any).detail ||
          'Could not process message'
        );
      }

      // UNKNOWN COMMAND

      if (data.intent === 'UNKNOWN') {

        addMessage(
          'assistant',
          data.message ||
          "I couldn't understand. Please try again."
        );

        return;
      }

      // CUSTOMER NOT FOUND OR MULTIPLE MATCHES

      if (data.customer_match) {

        const status = data.customer_match.status;
        const matched = data.customer_match.customers || [];

        if (status === 'NOT_FOUND') {

          if (data.can_add_customer && data.customer_name) {

            setNewCustomerName(data.customer_name);
            setOriginalTransactionText(cleanText);

            addMessage(
              'assistant',
              `Customer "${data.customer_name}" was not found. Please add this customer to continue.`
            );

          } else {

            addMessage(
              'assistant',
              'Customer not found. I could not identify the customer name from your sentence. Please type the customer name clearly.'
            );
          }

        } else if (status === 'MULTIPLE_MATCHES') {

          addMessage(
            'assistant',
            `Multiple customers found: ${matched.map(c => c.name).join(', ')}. Please use a more specific name.`
          );

        } else {

          addMessage(
            'assistant',
            'Customer could not be matched. Please check the name.'
          );
        }

        return;
      }

      // CHECK BALANCE

      
      // CHECK BALANCE

      if (
        data.intent === 'CHECK_BALANCE' &&
        data.customer
      ) {
        const customersResponse = await fetch(
          `${API_URL}/customers`
        );

        if (!customersResponse.ok) {
          throw new Error('Could not fetch customer balances.');
        }

        const customersData = await customersResponse.json();

        const matchedCustomer = customersData.customers?.find(
          (customer: {
            customer_id: number;
            name: string;
            balance: string | number;
          }) =>
            customer.customer_id === data.customer?.customer_id
        );

        if (!matchedCustomer) {
          addMessage(
            'assistant',
            `Customer ${data.customer.name} was matched, but balance details could not be found.`
          );
          return;
        }

        const balance = Number(matchedCustomer.balance);

        addMessage(
          'assistant',
          balance > 0
            ? `${matchedCustomer.name} ka current outstanding balance ₹${balance.toFixed(2)} hai.`
            : `${matchedCustomer.name} ka koi outstanding udhaar nahi hai.`
        );

        return;
      }


      // ADD UDHAAR OR REPAYMENT

      if (
        data.intent === 'ADD_UDHAAR' ||
        data.intent === 'RECORD_REPAYMENT'
      ) {

        if (
          !data.customer ||
          !data.requires_confirmation ||
          data.amount == null
        ) {

          addMessage(
            'assistant',
            data.message ||
            'Customer or amount information is missing.'
          );

          return;
        }

        setPendingPreview(data);

        const type =
          data.intent === 'ADD_UDHAAR'
            ? 'Credit (Udhaar)'
            : 'Repayment';

        addMessage(
          'assistant',
          `Please review your transaction:\n\nType: ${type}\nCustomer: ${data.customer.name}\nAmount: ₹${data.amount}\n\nConfirm below to save.`
        );

        return;
      }

      // EXPENSE

      if (data.intent === 'ADD_EXPENSE') {

        addMessage(
          'assistant',
          `Expense understood: ₹${data.amount}. Expense saving is not connected yet.`
        );

        return;
      }

      addMessage(
        'assistant',
        data.message || 'Please provide more details.'
      );

    } catch (error) {

      console.error('Text processing error:', error);

      addMessage(
        'assistant',
        error instanceof Error
          ? `Backend error: ${error.message}`
          : 'Something went wrong.'
      );

    } finally {
      setLoading(false);
    }
  };

  // --------------------------------
  // ADD CUSTOMER AND CONTINUE
  // --------------------------------

  const handleAddCustomer = async () => {

    const name = newCustomerName.trim();
    const transactionText = originalTransactionText;

    if (!name) {
      Alert.alert(
        'Customer name required',
        'Please enter the customer name.'
      );
      return;
    }

    if (!transactionText) {
      Alert.alert(
        'Transaction missing',
        'Please send the transaction again.'
      );
      return;
    }

    if (addingCustomer || loading || saving) return;

    setAddingCustomer(true);

    try {

      const response = await fetch(
        `${API_URL}/customers`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || 'Could not add customer.'
        );
      }

      addMessage(
        'assistant',
        data.already_exists
          ? `${data.name} already exists. Continuing with the transaction.`
          : `${data.name} added successfully. Now preparing your transaction.`
      );

      setNewCustomerName('');
      setOriginalTransactionText(null);

      // Re-process the original sentence.
      // This time the newly added customer should match.
      await processText(transactionText);

    } catch (error) {

      console.error('Add customer error:', error);

      addMessage(
        'assistant',
        error instanceof Error
          ? `Could not add customer: ${error.message}`
          : 'Could not add customer.'
      );

    } finally {
      setAddingCustomer(false);
    }
  };

  // --------------------------------
  // CANCEL ADD CUSTOMER
  // --------------------------------

  const cancelAddCustomer = () => {

    if (addingCustomer) return;

    setNewCustomerName('');
    setOriginalTransactionText(null);

    addMessage(
      'assistant',
      'Adding customer cancelled. No customer or transaction was saved.'
    );
  };

  // --------------------------------
  // START RECORDING
  // --------------------------------

  const startRecording = async () => {

    if (
      loading ||
      saving ||
      addingCustomer ||
      pendingPreview ||
      originalTransactionText
    ) {
      return;
    }

    try {

      const permission =
        await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {

        Alert.alert(
          'Microphone permission',
          'Please allow microphone access in your phone settings.'
        );

        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();

      recorder.record();

      console.log('Recording started');

    } catch (error) {

      console.error('Start recording error:', error);

      Alert.alert(
        'Recording error',
        error instanceof Error
          ? error.message
          : 'Could not start recording.'
      );
    }
  };

  // --------------------------------
  // STOP RECORDING AND SEND TO SARVAM
  // --------------------------------

  const stopRecording = async () => {

    if (loading || saving || addingCustomer) return;

    setLoading(true);

    try {

      await recorder.stop();

      const uri = recorder.uri;

      if (!uri) {
        throw new Error(
          'Recording file was not created.'
        );
      }

      const audioFile = new File(uri);

      console.log('Audio URI:', uri);
      console.log('Audio exists:', audioFile.exists);
      console.log('Audio size:', audioFile.size);

      if (!audioFile.exists || audioFile.size <= 0) {
        throw new Error(
          'Audio file is missing or empty.'
        );
      }

      addMessage(
        'assistant',
        'Listening to your recording...'
      );

      const formData = new FormData();

      formData.append('audio', audioFile);

      const response = await expoFetch(
        `${API_URL}/voice/transcribe`,
        {
          method: 'POST',
          body: formData,
        }
      );

      const data = await response.json();

      console.log('Transcription response:', data);

      if (!response.ok) {
        throw new Error(
          data.detail ||
          'Sarvam transcription failed.'
        );
      }

      if (
        typeof data.transcript !== 'string' ||
        !data.transcript.trim()
      ) {
        throw new Error(
          'No speech detected. Please speak clearly and try again.'
        );
      }

      const transcript = data.transcript.trim();

      console.log('Transcript:', transcript);

      addMessage('user', `🎙 ${transcript}`);

      setLoading(false);

      await processText(transcript);

    } catch (error) {

      console.error('Voice processing error:', error);

      setLoading(false);

      addMessage(
        'assistant',
        error instanceof Error
          ? `Voice processing failed: ${error.message}`
          : 'Could not process recording.'
      );

    } finally {

      try {

        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });

      } catch (error) {
        console.log('Audio mode reset:', error);
      }
    }
  };

  // --------------------------------
  // MICROPHONE BUTTON
  // --------------------------------

  const handleMicPress = () => {

    if (
      loading ||
      saving ||
      addingCustomer ||
      pendingPreview ||
      originalTransactionText
    ) {
      return;
    }

    if (recorderState.isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  // --------------------------------
  // CONFIRM TRANSACTION
  // --------------------------------

  const confirmTransaction = async () => {

    if (!pendingPreview || saving) return;

    const preview = pendingPreview;

    if (
      !preview.customer ||
      preview.amount == null
    ) {

      addMessage(
        'assistant',
        'Customer or amount is missing. Nothing was saved.'
      );

      return;
    }

    setSaving(true);

    try {

      const response = await fetch(
        `${API_URL}/ledger/confirm`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            request_id: `${Date.now()}-${Math.random()}`,
            intent: preview.intent,
            customer_id: preview.customer.customer_id,
            amount: preview.amount,
            note: 'Added through VyapaarMitra voice assistant',
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
          'Could not save transaction.'
        );
      }

      setPendingPreview(null);

      addMessage(
        'assistant',
        `Transaction saved successfully!\n\nCustomer: ${data.customer_name}\nType: ${data.entry_type}\nAmount: ₹${data.amount}\nPrevious balance: ₹${data.previous_balance}\nNew outstanding balance: ₹${data.new_balance}`
      );

    } catch (error) {

      console.error('Save transaction error:', error);

      addMessage(
        'assistant',
        error instanceof Error
          ? `Save failed: ${error.message}`
          : 'Transaction could not be saved.'
      );

    } finally {
      setSaving(false);
    }
  };

  // --------------------------------
  // CANCEL TRANSACTION
  // --------------------------------

  const cancelTransaction = () => {

    if (saving) return;

    setPendingPreview(null);

    addMessage(
      'assistant',
      'Transaction cancelled. Nothing was saved.'
    );
  };

  // --------------------------------
  // SEND TYPED MESSAGE
  // --------------------------------

  const handleSend = () => {

    const text = message.trim();

    if (
      !text ||
      loading ||
      saving ||
      addingCustomer ||
      pendingPreview ||
      originalTransactionText ||
      recorderState.isRecording
    ) {
      return;
    }

    setMessage('');

    addMessage('user', text);

    processText(text);
  };

  const pendingCustomerName =
    pendingPreview?.customer?.name;

  // --------------------------------
  // UI
  // --------------------------------

  return (
    <SafeAreaView style={styles.safeArea}>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
      >

        {/* HEADER */}

        <View style={styles.header}>

          <View style={styles.avatar}>
            <Text style={styles.avatarText}>VM</Text>
          </View>

          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>
              VyapaarMitra AI
            </Text>

            <Text style={styles.headerSubtitle}>
              Your business assistant
            </Text>
          </View>

          <View style={styles.statusDot} />

        </View>

        {/* CHAT */}

        <ScrollView
          style={styles.chatArea}
          contentContainerStyle={styles.chatContent}
          keyboardShouldPersistTaps="handled"
        >

          <Text style={styles.today}>TODAY</Text>

          {messages.map(item => (

            <View
              key={item.id}
              style={[
                styles.messageRow,
                item.sender === 'user'
                  ? styles.userRow
                  : styles.assistantRow,
              ]}
            >

              {item.sender === 'assistant' && (

                <View style={styles.smallAvatar}>
                  <Text style={styles.smallAvatarText}>
                    VM
                  </Text>
                </View>

              )}

              <View
                style={[
                  styles.bubble,
                  item.sender === 'user'
                    ? styles.userBubble
                    : styles.assistantBubble,
                ]}
              >

                <Text
                  style={[
                    styles.messageText,
                    item.sender === 'user'
                      ? styles.userText
                      : styles.assistantText,
                  ]}
                >
                  {item.text}
                </Text>

                <Text
                  style={[
                    styles.time,
                    item.sender === 'user'
                      ? styles.userTime
                      : styles.assistantTime,
                  ]}
                >
                  {item.time}
                </Text>

              </View>

            </View>

          ))}

          {loading && (

            <View style={styles.loadingRow}>
              <ActivityIndicator color={CYAN} />

              <Text style={styles.loadingText}>
                Processing your request...
              </Text>
            </View>

          )}

          {/* ADD CUSTOMER CARD */}

          {!!originalTransactionText && (

            <View style={styles.addCustomerCard}>

              <Text style={styles.addCustomerTitle}>
                Customer not found
              </Text>

              <Text style={styles.addCustomerDescription}>
                Add this customer to your customer list to continue.
              </Text>

              <Text style={styles.fieldLabel}>
                Customer name
              </Text>

              <TextInput
                style={styles.customerInput}
                value={newCustomerName}
                onChangeText={setNewCustomerName}
                placeholder="Enter customer name"
                placeholderTextColor="#94A3B8"
                editable={!addingCustomer}
                maxLength={100}
              />

              <TouchableOpacity
                style={[
                  styles.addCustomerButton,
                  addingCustomer && styles.disabledButton,
                ]}
                onPress={handleAddCustomer}
                disabled={
                  addingCustomer ||
                  !newCustomerName.trim()
                }
              >

                {addingCustomer ? (

                  <ActivityIndicator color="#FFFFFF" />

                ) : (

                  <Text style={styles.addCustomerButtonText}>
                    + Add Customer
                  </Text>

                )}

              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={cancelAddCustomer}
                disabled={addingCustomer}
              >

                <Text style={styles.cancelText}>
                  Cancel
                </Text>

              </TouchableOpacity>

            </View>

          )}

          {/* TRANSACTION CONFIRMATION CARD */}

          {pendingPreview && (

            <View style={styles.confirmCard}>

              <Text style={styles.confirmTitle}>
                Confirm transaction
              </Text>

              <Text style={styles.confirmDescription}>
                {pendingPreview.intent === 'ADD_UDHAAR'
                  ? 'Credit (Udhaar)'
                  : 'Repayment'}
              </Text>

              <Text style={styles.confirmDescription}>
                Customer: {pendingCustomerName}
              </Text>

              <Text style={styles.confirmAmount}>
                ₹{pendingPreview.amount}
              </Text>

              <TouchableOpacity
                style={styles.confirmButton}
                onPress={confirmTransaction}
                disabled={saving}
              >

                <Text style={styles.confirmButtonText}>
                  {saving ? 'Saving...' : 'Confirm and Save'}
                </Text>

              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={cancelTransaction}
                disabled={saving}
              >

                <Text style={styles.cancelText}>
                  Cancel
                </Text>

              </TouchableOpacity>

            </View>

          )}

        </ScrollView>

        {/* INPUT SECTION */}

        <View style={styles.inputSection}>

          <Text style={styles.inputHint}>
            {recorderState.isRecording
              ? '🔴 Recording... Tap to stop'
              : 'Ask about your business or record a transaction'}
          </Text>

          <View style={styles.inputBox}>

            <TextInput
              style={styles.input}
              value={message}
              onChangeText={setMessage}
              placeholder="Type a message..."
              placeholderTextColor="#94A3B8"
              multiline
              editable={
                !loading &&
                !saving &&
                !addingCustomer &&
                !pendingPreview &&
                !originalTransactionText &&
                !recorderState.isRecording
              }
            />

            <TouchableOpacity
              style={[
                styles.micButton,
                recorderState.isRecording &&
                  styles.recordingButton,
              ]}
              onPress={handleMicPress}
              disabled={
                loading ||
                saving ||
                addingCustomer ||
                !!pendingPreview ||
                !!originalTransactionText
              }
            >

              <Text style={styles.micIcon}>
                {recorderState.isRecording ? '■' : '🎙'}
              </Text>

            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.sendButton,
                !message.trim() && styles.disabledButton,
              ]}
              onPress={handleSend}
              disabled={
                !message.trim() ||
                loading ||
                saving ||
                addingCustomer ||
                !!pendingPreview ||
                !!originalTransactionText
              }
            >

              <Text style={styles.sendIcon}>➤</Text>

            </TouchableOpacity>

          </View>

          <Text style={styles.footer}>
            Every transaction requires your confirmation
          </Text>

        </View>

      </KeyboardAvoidingView>

    </SafeAreaView>
  );
}


// --------------------------------
// STYLES
// --------------------------------

const styles = StyleSheet.create({

  flex: {
    flex: 1,
  },

  safeArea: {
    flex: 1,
    backgroundColor: BG,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E8EEF5',
  },

  avatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },

  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },

  headerTitle: {
    color: BLUE,
    fontSize: 16,
    fontWeight: '800',
  },

  headerSubtitle: {
    color: '#718096',
    fontSize: 11,
    marginTop: 3,
  },

  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#16A34A',
  },

  chatArea: {
    flex: 1,
  },

  chatContent: {
    padding: 15,
    paddingBottom: 25,
  },

  today: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginVertical: 16,
  },

  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 15,
    gap: 8,
  },

  userRow: {
    justifyContent: 'flex-end',
  },

  assistantRow: {
    justifyContent: 'flex-start',
  },

  smallAvatar: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },

  smallAvatarText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },

  bubble: {
    maxWidth: '83%',
    padding: 13,
    borderRadius: 16,
  },

  userBubble: {
    backgroundColor: BLUE,
    borderBottomRightRadius: 4,
  },

  assistantBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EEF5',
    borderBottomLeftRadius: 4,
  },

  messageText: {
    fontSize: 13,
    lineHeight: 21,
  },

  userText: {
    color: '#FFFFFF',
  },

  assistantText: {
    color: '#26374D',
  },

  time: {
    fontSize: 9,
    textAlign: 'right',
    marginTop: 7,
  },

  userTime: {
    color: '#C8DCFF',
  },

  assistantTime: {
    color: '#94A3B8',
  },

  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 35,
    marginBottom: 15,
    gap: 8,
  },

  loadingText: {
    color: BLUE,
    fontSize: 12,
  },

  // ADD CUSTOMER CARD

  addCustomerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginLeft: 35,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#DCE7F3',
  },

  addCustomerTitle: {
    color: BLUE,
    fontSize: 16,
    fontWeight: '800',
  },

  addCustomerDescription: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
    marginBottom: 14,
  },

  fieldLabel: {
    color: '#52657D',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },

  customerInput: {
    backgroundColor: BG,
    borderWidth: 1,
    borderColor: '#DCE7F3',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: '#172B4D',
    fontSize: 14,
  },

  addCustomerButton: {
    backgroundColor: BLUE,
    borderRadius: 11,
    padding: 14,
    alignItems: 'center',
    marginTop: 13,
  },

  addCustomerButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },

  // CONFIRMATION CARD

  confirmCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginLeft: 35,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#DCE7F3',
  },

  confirmTitle: {
    color: BLUE,
    fontSize: 15,
    fontWeight: '800',
  },

  confirmDescription: {
    color: '#52657D',
    fontSize: 13,
    marginTop: 8,
  },

  confirmAmount: {
    color: BLUE,
    fontSize: 23,
    fontWeight: '900',
    marginTop: 10,
  },

  confirmButton: {
    backgroundColor: BLUE,
    borderRadius: 11,
    padding: 14,
    alignItems: 'center',
    marginTop: 15,
  },

  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  cancelButton: {
    alignItems: 'center',
    padding: 10,
  },

  cancelText: {
    color: '#718096',
    fontWeight: '600',
  },

  // INPUT SECTION

  inputSection: {
    backgroundColor: '#FFFFFF',
    padding: 13,
    borderTopWidth: 1,
    borderTopColor: '#E8EEF5',
  },

  inputHint: {
    color: '#718096',
    fontSize: 11,
    marginBottom: 9,
  },

  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BG,
    borderRadius: 15,
    padding: 6,
    borderWidth: 1,
    borderColor: '#E1E8F0',
  },

  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 90,
    paddingHorizontal: 9,
    color: '#172B4D',
    fontSize: 13,
  },

  micButton: {
    height: 41,
    width: 41,
    borderRadius: 12,
    backgroundColor: '#E5F8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },

  recordingButton: {
    backgroundColor: '#FEE2E2',
  },

  micIcon: {
    fontSize: 19,
    color: BLUE,
  },

  sendButton: {
    height: 41,
    width: 41,
    borderRadius: 12,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabledButton: {
    opacity: 0.45,
  },

  sendIcon: {
    color: '#FFFFFF',
    fontSize: 20,
  },

  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 9,
  },

});
