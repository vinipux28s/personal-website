import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AssigneeSelectorProps {
  selectedAssignee: string; // This is the ID
  onChange: (assigneeId: string) => void;
}

export function AssigneeSelector({ selectedAssignee, onChange }: AssigneeSelectorProps) {
  const { user } = useAuth();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState('');

  // Construct assignees list based on current user
  // The user asked to "ONLY LIST THE CURRENT USER"
  const assignees = user ? [{
    id: user.id,
    name: user.name,
    avatar: user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`
  }] : [];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredAssignees = assignees.filter(a => 
    a.name.toLowerCase().includes(filter.toLowerCase())
  );

  const selectedAssigneeData = assignees.find(a => a.id === selectedAssignee);

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => setShowMenu(!showMenu)}
          className="text-xs font-semibold text-gray-400 hover:text-gray-300 transition-colors"
        >
          Assignees
        </button>
        <button 
          type="button" 
          onClick={() => setShowMenu(!showMenu)}
          className="text-gray-500 hover:text-gray-400"
        >
          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
            <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
          </svg>
        </button>
      </div>
      
      {/* Selected Assignee Display */}
      {selectedAssigneeData ? (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-white/5 mb-2 border border-white/10">
          <img 
            src={selectedAssigneeData.avatar} 
            alt={selectedAssigneeData.name}
            className="h-5 w-5 rounded-full"
          />
          <span className="text-sm text-gray-300 truncate">
            {selectedAssigneeData.name}
          </span>
          <button
            type="button"
            onClick={() => onChange('')}
            className="ml-auto text-gray-500 hover:text-gray-400"
          >
            ×
          </button>
        </div>
      ) : (
        <div className="text-xs text-gray-500 mb-2">
          No one assigned
        </div>
      )}
      
      {/* Assignee Selection Modal */}
      <AnimatePresence>
        {showMenu && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.1 }}
            className="absolute right-0 z-50 w-72 mt-1 rounded-lg border border-[#30363d] bg-[#161b22] shadow-2xl"
            style={{ maxHeight: '400px', overflowY: 'auto' }}
          >
            <div className="p-2">
              <div className="px-2 py-1.5 text-xs font-semibold text-gray-400 border-b border-[#30363d]">
                Assign to...
              </div>
              {/* Assign Me Button */}
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(user.id);
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs hover:bg-[#21262d] border-b border-[#30363d] text-left transition-colors mt-2"
                >
                  <div className={`w-4 h-4 flex items-center justify-center flex-shrink-0 border rounded ${selectedAssignee === user.id ? 'bg-[#0070f3] border-[#0070f3]' : 'border-gray-600 bg-[#161b22]'}`}>
                    {selectedAssignee === user.id && <Check className="h-3 w-3 text-white" />}
                  </div>
                  <img 
                    src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
                    alt={user.name}
                    className="h-5 w-5 rounded-full"
                  />
                  <span className="font-medium text-white flex-1">Assign me</span>
                </button>
              )}
              <div className="mt-2">
                <input
                  type="text"
                  placeholder="Filter people"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-[#0d1117] border border-[#30363d] rounded text-white placeholder-gray-500 focus:border-[#58a6ff] focus:outline-none"
                />
              </div>
              <div className="mt-2 max-h-60 overflow-y-auto">
                {filteredAssignees.map((assignee) => {
                  const isSelected = selectedAssignee === assignee.id;
                  return (
                    <button
                      key={assignee.id}
                      type="button"
                      onClick={() => {
                        onChange(isSelected ? '' : assignee.id);
                        setShowMenu(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs hover:bg-[#21262d] border-b border-[#30363d] last:border-0 text-left group transition-colors"
                    >
                      <div className={`w-4 h-4 flex items-center justify-center flex-shrink-0 border rounded ${isSelected ? 'bg-[#0070f3] border-[#0070f3]' : 'border-gray-600 bg-[#161b22]'}`}>
                        {isSelected && <Check className="h-3 w-3 text-white" />}
                      </div>
                      <img 
                        src={assignee.avatar} 
                        alt={assignee.name}
                        className="h-5 w-5 rounded-full"
                      />
                      <span className="font-medium text-white flex-1">{assignee.name}</span>
                    </button>
                  );
                })}
                {filteredAssignees.length === 0 && (
                    <div className="px-4 py-2 text-xs text-gray-500 text-center">
                        {user ? 'No one found' : 'Please login to assign'}
                    </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}