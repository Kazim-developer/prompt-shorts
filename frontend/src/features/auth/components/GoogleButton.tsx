"use client";

import Image from "next/image";
import clsx from "clsx";

interface GoogleButtonProps {
  text: string;
}

const GoogleButton = ({ text }: GoogleButtonProps) => {
  const handleGoogleLogin = () => {
    window.location.href = `${process.env.NEXT_PUBLIC_API_URL}/auth/google`;
  };

  return (
    <section
      className={clsx(
        "flex items-center justify-center gap-[1rem] px-4 py-2 border-1 border-[#ccc] rounded-md hover:bg-[#eee] cursor-pointer mx-auto",
      )}
      onClick={handleGoogleLogin}
    >
      <Image
        src="/assets/google-icon.png"
        alt="Google"
        width={20}
        height={20}
      />
      <p>{text} with Google</p>
    </section>
  );
};

export default GoogleButton;
