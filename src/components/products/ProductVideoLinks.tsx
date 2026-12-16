import Image from 'next/image';
import { ArrowUpRight, Youtube } from 'lucide-react';
import type { ProductVideo } from '@/lib/product-videos';
import styles from './ProductVideoLinks.module.css';

export default function ProductVideoLinks({ videos }: { videos: readonly ProductVideo[] }) {
  if (!videos.length) return null;
  return <section id="machine-videos" className="section" aria-labelledby="machine-videos-heading">
    <div className="container">
      <h2 id="machine-videos-heading">Watch this machine on YouTube</h2>
      <p>Machine and application demonstrations from the Spectra Pack Machines channel. Confirm the demonstrated configuration, included equipment and sample-trial arrangement for your order.</p>
      <ul className={styles.list}>
        {videos.map(video => <li key={video.id}>
          <a className={styles.card} href={video.url} target="_blank" rel="noopener noreferrer">
            <Image className={styles.thumbnail} src={video.thumbnail_url} alt="" width={480} height={360} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" />
            <div className={styles.content}>
              <h3>{video.label}</h3>
              <span className={styles.action}><Youtube size={20} aria-hidden="true" /> Watch on YouTube <ArrowUpRight size={18} aria-hidden="true" /></span>
              <span className={styles.newTab}>Opens in a new tab</span>
            </div>
          </a>
        </li>)}
      </ul>
    </div>
  </section>;
}
