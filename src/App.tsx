import { useState, useEffect, FormEvent } from 'react';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User,
  signOut
} from 'firebase/auth';
import { db, auth } from './firebase';
import { LogIn, LogOut, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NameEntry {
  id: string;
  name: string;
  userId: string;
  createdAt: Timestamp;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [names, setNames] = useState<NameEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setNames([]);
      return;
    }

    const q = query(
      collection(db, 'names'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const entries: NameEntry[] = [];
      snapshot.forEach((doc) => {
        entries.push({ id: doc.id, ...doc.data() } as NameEntry);
      });
      setNames(entries);
    }, (err) => {
      console.error("Firestore error:", err);
      setError("Failed to load names. Check security rules.");
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Login error:", err);
      setError("Failed to sign in.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !user) return;

    try {
      await addDoc(collection(db, 'names'), {
        name: name.trim(),
        userId: user.uid,
        createdAt: serverTimestamp()
      });
      setName('');
    } catch (err) {
      console.error("Add error:", err);
      setError("Failed to save name.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <nav className="bg-white border-b border-gray-200 px-4 py-3 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded-lg">
            <UserIcon className="w-5 h-5 text-white" />
          </div>
          <h1 className="font-bold text-xl tracking-tight">Name Tracker</h1>
        </div>
        
        {user ? (
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-medium">{user.displayName}</span>
              <span className="text-xs text-gray-500">{user.email}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        ) : (
          <button 
            onClick={handleLogin}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white font-medium rounded-full hover:bg-blue-700 transition-all shadow-sm"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </button>
        )}
      </nav>

      <main className="max-w-2xl mx-auto p-6">
        {!user ? (
          <div className="text-center py-20">
            <div className="bg-blue-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <UserIcon className="w-10 h-10 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Welcome to Name Tracker</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Sign in with your Google account to start saving and managing names in your personal database.
            </p>
            <button 
              onClick={handleLogin}
              className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              Get Started
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold mb-4">Add New Name</h3>
              <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter a name..."
                  className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                  maxLength={100}
                />
                <button
                  type="submit"
                  disabled={!name.trim()}
                  className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </form>
              {error && (
                <p className="mt-3 text-sm text-red-600 font-medium">{error}</p>
              )}
            </section>

            <section>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Your Saved Names</h3>
                <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                  {names.length} {names.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              <div className="grid gap-3">
                <AnimatePresence mode="popLayout">
                  {names.length === 0 ? (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200"
                    >
                      <p className="text-gray-400">No names saved yet. Add one above!</p>
                    </motion.div>
                  ) : (
                    names.map((entry) => (
                      <motion.div
                        key={entry.id}
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center group hover:border-blue-200 transition-colors"
                      >
                        <div>
                          <p className="font-medium text-gray-900">{entry.name}</p>
                          <p className="text-xs text-gray-500">
                            {entry.createdAt?.toDate().toLocaleDateString()} at {entry.createdAt?.toDate().toLocaleTimeString()}
                          </p>
                        </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
