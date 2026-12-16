import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, Bookmark, Gitlab, MessageCircle, Plus, Search, X } from 'lucide-react';
import { useSiteLocale } from '../../i18n/locale-context';
import { portfolioHref } from '../../lib/portfolio-routing';
import './dotlink-demo.css';

type Reply = { author: string; text: string };
type Post = {
  id: number;
  author: string;
  community: string;
  title: string;
  text: string;
  score: number;
  vote: number;
  saved: boolean;
  comments: Reply[];
};
const channels = ['React', '.NET', 'Systems'] as const;
const samples: Post[] = [
  {
    id: 3, author: 'Mila', community: 'Systems', title: 'What happens if two tabs edit the same note?',
    text: 'I used to save the entire note on every edit. Opening a second tab was enough to lose changes. Now I merge Yjs updates before saving a snapshot. How do you test concurrent edits?',
    score: 18, vote: 0, saved: false,
    comments: [
      { author: 'Ivan', text: 'Try applying the same update twice, then repeat the test with the order reversed.' },
      { author: 'Mila', text: 'That caught a duplicate paragraph in my initial import. Thanks!' },
    ],
  },
  {
    id: 2, author: 'Alex', community: '.NET', title: 'A faster way to page through a busy feed',
    text: 'We switched from offsets to a cursor containing the creation time and post ID. A new post at the top no longer pushes a duplicate into the next page.',
    score: 31, vote: 0, saved: false,
    comments: [{ author: 'Mila', text: 'The secondary sort key matters even more when a bulk import gives multiple posts the same timestamp.' }],
  },
  {
    id: 1, author: 'Ivan', community: 'React', title: 'Small fix for keyboard navigation',
    text: 'When an image preview closes, return focus to the button that opened it. Test by opening a gallery, pressing Escape and then pressing Tab. Where does focus go?',
    score: 12, vote: 0, saved: false, comments: [],
  },
];

function FeedPost({ post, update }: { post: Post; update: (patch: Partial<Post>) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [reply, setReply] = useState('');
  // As in the DotLink dashboard, the same vote toggles off. Switching votes changes the score by two.
  const vote = (value: number) => update({ vote: post.vote === value ? 0 : value });
  return <article aria-labelledby={'title-' + post.id} className="dl-card">
    <div className="dl-author"><span aria-hidden="true">{post.author.charAt(0)}</span>
      <strong>{post.author}</strong><span>in {post.community}</span>
    </div>
    <h2 id={'title-' + post.id}>{post.title}</h2>
    <p>{post.text}</p>
    <div className="dl-actions">
      <button type="button" aria-label="Upvote" aria-pressed={post.vote === 1} onClick={() => vote(1)}><ArrowUp size={18} /></button>
      <strong aria-live="polite">{post.score + post.vote}</strong>
      <button type="button" aria-label="Downvote" aria-pressed={post.vote === -1} onClick={() => vote(-1)}><ArrowDown size={18} /></button>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <MessageCircle size={16} />{post.comments.length} {post.comments.length === 1 ? 'reply' : 'replies'}
      </button>
      <button type="button" aria-label="Save post" aria-pressed={post.saved} onClick={() => update({ saved: !post.saved })}>
        <Bookmark size={17} fill={post.saved ? 'currentColor' : 'none'} />
      </button>
    </div>
    {expanded && <div className="dl-replies">
      {post.comments.map((item, index) => <p key={index}><strong>{item.author}</strong> {item.text}</p>)}
      <form onSubmit={event => {
        event.preventDefault();
        if (!reply.trim()) return;
        update({ comments: [...post.comments, { author: 'You', text: reply.trim() }] });
        setReply('');
      }}>
        <input aria-label="Write a reply" placeholder="Write a reply…" maxLength={500}
          value={reply} onChange={event => setReply(event.target.value)} />
        <button className="dl-primary" disabled={!reply.trim()}>Reply</button>
      </form>
    </div>}
  </article>;
}

export default function DotLinkDemo() {
  const { locale } = useSiteLocale();
  const [posts, setPosts] = useState(samples);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Latest');
  const [writing, setWriting] = useState(false);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [community, setCommunity] = useState<string>(channels[0]);
  const create = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.title = 'DotLink · Interactive feed demo';
    document.querySelector('meta[name="description"]')?.setAttribute('content', 'Try an interactive local sample of the DotLink developer community feed.');
  }, []);
  const close = () => {
    setWriting(false);
    create.current?.focus({ preventScroll: true });
  };
  const query = search.trim().toLowerCase();
  const filtered = posts.filter(post => (filter !== 'Saved' || post.saved) &&
    [post.author, post.title, post.text, post.community].some(field => field.toLowerCase().includes(query)));
  if (filter === 'Trending') filtered.sort((a, b) => b.score + b.vote - a.score - a.vote);

  return <div className="dl-demo" lang="en">
    <header>
      <a href={portfolioHref(locale) + '#projects'}><ArrowLeft size={17} />Portfolio</a>
      <strong>DOTLINK</strong>
      <a href="https://gitlab.com/vinipux28/dotlink" target="_blank" rel="noopener noreferrer"><Gitlab size={16} />Source <ArrowUpRight size={14} /></a>
    </header>
    <main>
      <p className="dl-label">Interactive demo</p>
      <h1>Developer feed</h1>
      <p>Try a vote, save a post or join a thread. This sample runs in your tab. Refresh to reset it.</p>
      <div className="dl-tools">
        <label><Search size={18} /><input type="search" aria-label="Search posts" placeholder="Search posts" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <button className="dl-primary" type="button" aria-expanded={writing} ref={create} onClick={() => setWriting(!writing)}>
          {writing ? <X size={17} /> : <Plus size={17} />}{writing ? 'Close' : 'New post'}
        </button>
      </div>
      {writing && <form className="dl-compose dl-card" onKeyDown={event => { if (event.key === 'Escape') close(); }} onSubmit={event => {
        event.preventDefault();
        if (!title.trim() || !text.trim()) return;
        setPosts(current => [{ id: current.length + 1, author: 'You', title: title.trim(), text: text.trim(), community,
          saved: false, comments: [], score: 0, vote: 0 }, ...current]);
        setSearch('');
        setFilter('Latest');
        setTitle('');
        setText('');
        close();
      }}>
        <label>Title<input autoFocus value={title} onChange={event => setTitle(event.target.value)} maxLength={110} required /></label>
        <label>Post<textarea rows={3} value={text} onChange={event => setText(event.target.value)} maxLength={1200} required /></label>
        <div>
          <select aria-label="Community" value={community} onChange={event => setCommunity(event.target.value)}>
            {channels.map(channel => <option key={channel}>{channel}</option>)}
          </select>
          <button type="submit" className="dl-primary" disabled={!title.trim() || !text.trim()}>Add to demo</button>
        </div>
      </form>}
      <div className="dl-filter" role="group" aria-label="Feed view">
        {['Latest', 'Trending', 'Saved'].map(key =>
          <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{key}</button>)}
      </div>
      {filtered.map(post => <FeedPost key={post.id} post={post} update={patch =>
        setPosts(current => current.map(item => post.id === item.id ? { ...item, ...patch } : item))} />)}
      {!filtered.length && <div className="dl-empty dl-card" role="status">
        <p>{query ? 'No matching posts.' : 'Use the bookmark button on a post to save it here.'}</p>
        <button type="button" onClick={() => { setSearch(''); setFilter('Latest'); }}>Show all posts</button>
      </div>}
    </main>
  </div>;
}
