import Image from "next/image";

export default function DbdLogo() {
  return (
    <Image
      src="/images/dbd.png"
      alt="DBD กรมพัฒนาธุรกิจการค้า"
      width={605}
      height={353}
      unoptimized
      className="mx-auto mt-5 block h-auto w-40 max-w-full rounded-xl bg-white sm:w-44"
    />
  );
}
