import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Folder } from 'lucide-react';
import { projectsData } from '../../projects/ProjectSlider';

interface ProjectSelectorProps {
  selectedProjects: string[];
  onChange: (projectIds: string[]) => void;
  trigger?: React.ReactNode;
}

export function ProjectSelector({ selectedProjects, onChange, trigger }: ProjectSelectorProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredProjects = projectsData.filter(p => 
    p.title.toLowerCase().includes(filter.toLowerCase()) || 
    p.description.toLowerCase().includes(filter.toLowerCase())
  );

  const toggleProject = (id: string) => {
    if (selectedProjects.includes(id)) {
      onChange(selectedProjects.filter(p => p !== id));
    } else {
      onChange([...selectedProjects, id]);
    }
  };

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => setShowMenu(!showMenu)}
          className="text-xs font-semibold text-gray-400 hover:text-gray-300 transition-colors"
        >
          Projects
        </button>
        {trigger ? (
          <div onClick={() => setShowMenu(!showMenu)} className="cursor-pointer">
            {trigger}
          </div>
        ) : (
          <button 
            type="button" 
            onClick={() => setShowMenu(!showMenu)}
            className="text-gray-500 hover:text-gray-400"
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
              <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
            </svg>
          </button>
        )}
      </div>
      
      {/* Selected Projects Display */}
      {selectedProjects.length > 0 ? (
        <div className="flex flex-wrap gap-2 mb-2">
          {selectedProjects.map(pid => {
            const p = projectsData.find(pd => pd.id === pid);
            if (!p) return null;
            return (
              <div key={pid} className="flex items-center gap-2 p-2 rounded-lg bg-white/5 border border-white/10">
                <Folder className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-300 truncate max-w-[150px]">
                  {p.title}
                </span>
                <button
                  type="button"
                  onClick={() => toggleProject(pid)}
                  className="ml-auto text-gray-500 hover:text-gray-400"
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-xs text-gray-500 mb-2">
          None yet
        </div>
      )}
      
      {/* Project Selection Modal */}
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
                Select project
              </div>
              <div className="mt-2">
                <input
                  type="text"
                  placeholder="Filter projects"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-[#0d1117] border border-[#30363d] rounded text-white placeholder-gray-500 focus:border-[#58a6ff] focus:outline-none"
                />
              </div>
              <div className="mt-2 max-h-60 overflow-y-auto">
                {filteredProjects.map((project) => {
                  const isSelected = selectedProjects.includes(project.id);
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => toggleProject(project.id)}
                      className="w-full flex items-start gap-3 px-4 py-2.5 text-xs hover:bg-[#21262d] border-b border-[#30363d] last:border-0 text-left group transition-colors"
                    >
                      <div className={`w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5 border rounded ${isSelected ? 'bg-[#0070f3] border-[#0070f3]' : 'border-gray-600 bg-[#161b22]'}`}>
                        {isSelected && <Check className="h-3 w-3 text-white" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Folder className="h-4 w-4 text-gray-400" />
                          <span className="font-medium text-white">{project.title}</span>
                        </div>
                        <div className="text-gray-500 mt-1 leading-relaxed line-clamp-2">
                          {project.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
                {filteredProjects.length === 0 && (
                    <div className="px-4 py-2 text-xs text-gray-500 text-center">
                        No projects found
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
