"use client";

import { useEffect, useState } from "react";

import { PortalDashboard } from "@/components/portal-dashboard";
import { samplePortalData, fetchPortalData } from "@/lib/data";

export default function CSRView() {
  const [state, setState] = useState({ data: samplePortalData, loading: true, errorMessage: null });

  useEffect(() => {
    let active = true;
    fetchPortalData().then((result) => {
      if (active) setState({ data: result.data, loading: false, errorMessage: result.errorMessage });
    });
    return () => { active = false; };
  }, []);

  return <PortalDashboard data={state.data} loading={state.loading} errorMessage={state.errorMessage} mode="csr" />;
}
