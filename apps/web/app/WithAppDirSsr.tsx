import type { GetServerSideProps, GetServerSidePropsContext } from "next";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

export function decodeParams(params: Record<string, any>): Record<string, any> {
  return Object.entries(params).reduce((acc, [key, value]) => {
    if (Array.isArray(value)) {
      acc[key] = value.map((item) => decodeURIComponent(item));
      return acc;
    }
    if (value !== undefined) {
      acc[key] = decodeURIComponent(value as string);
    } else {
      acc[key] = value;
    }
    return acc;
  }, {} as Record<string, any>);
}

export const withAppDirSsr =
  <T extends Record<string, any>>(getServerSideProps: GetServerSideProps<T>) =>
  async ({ params, searchParams }: { params: Record<string, any>; searchParams: Record<string, any> }) => {
    const h = await headers();
    const c = await cookies();

    const reqHeaders: Record<string, string> = {};
    h.forEach((value, key) => {
      reqHeaders[key] = value;
    });

    const reqCookies: Record<string, string> = {};
    c.getAll().forEach((cookie) => {
      reqCookies[cookie.name] = cookie.value;
    });

    const decodedParams = decodeParams(params);

    const legacyContext = {
      params: decodedParams,
      query: { ...searchParams, ...decodedParams },
      req: { headers: reqHeaders, cookies: reqCookies },
      res: {
        setHeader: () => {
          // No-op for App Router compatibility
        },
      },
    } as unknown as GetServerSidePropsContext;

    const ssrResponse = await getServerSideProps(legacyContext);

    if ("redirect" in ssrResponse) {
      redirect(ssrResponse.redirect.destination);
    }
    if ("notFound" in ssrResponse) {
      notFound();
    }

    const props = await Promise.resolve(ssrResponse.props);

    return {
      ...props,
    };
  };
