import { useEffect, useState } from 'react';
import { request } from './content/api';
import { defaultSite, siteDataSchema, type SiteData } from './content/model';
import { PublishedBlock, SiteLayout } from './content/SiteBlocks';
import { SiteProvider } from './content/SiteProvider';

const original = defaultSite();

export default function Website() {
  const [data, setData] = useState(original);
  useEffect(() => {
    const controller = new AbortController();
    void request<{ data: SiteData }>('/api/site', { signal: controller.signal }).then(({ data }) => {
      const parsed = siteDataSchema.safeParse(data);
      if (parsed.success) setData(parsed.data);
    }).catch(() => {
      // Render the original landing page if storage is temporarily unavailable.
    });
    return () => controller.abort();
  }, []);
  return <SiteProvider data={data}><SiteLayout fields={data.root.props}>
    {data.root.props.sections.map((block) => <PublishedBlock key={block.props.id} block={block} />)}
  </SiteLayout></SiteProvider>;
}
