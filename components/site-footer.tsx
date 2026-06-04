import logo from '@/assets/images/no_meta_logo.png';
import Image from 'next/image';

export default function SiteFooter() {
  return (
    <footer className="mt-auto border-t bg-card">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className='flex gap-6 items-center'>
          <Image src={logo} alt='No Meta Logo' width={70} />
          <div>
            <p>
              Sponsored by <strong className="text-foreground">NO META</strong>
            </p>
            <p>
              Special thanks to{" "}
              <strong className="text-foreground">Justkiss</strong> for keeping up
              the spirit of the blackzone.
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <a
            className="transition-colors hover:text-foreground"
            href="https://www.youtube.com/@JustKiss_AO"
            target="_blank"
            rel="noopener noreferrer"
          >
            YouTube
          </a>
          <a
            className="transition-colors hover:text-foreground"
            href="https://discord.gg/fyuZwzTF4F"
            target="_blank"
            rel="noopener noreferrer"
          >
            Discord
          </a>
        </div>
      </div>
    </footer>
  );
}
