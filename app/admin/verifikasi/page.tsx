'use client';

import AuthGuard from '@/components/AuthGuard';
import { useVerifikasiData } from '@/lib/hooks/useVerifikasiData';
import {
  VerifikasiHeaderAndStats,
  VerifikasiOrdersTable,
} from '@/components/admin/verifikasi/VerifikasiStatsAndTable';
import { VerifikasiModals } from '@/components/admin/verifikasi/VerifikasiModals';

export default function VerifikasiPage() {
  const {
    pembelianList,
    loadingData,
    errorMessage,
    statusMsg,
    setStatusMsg,
    previewBuktiModal,
    setPreviewBuktiModal,
    isProcessing,
    isUpdatingProof,
    isDownloadingProof,
    paguTotal,
    showPaguModal,
    setShowPaguModal,
    isSavingPagu,
    rejectTargetOrder,
    setRejectTargetOrder,
    cancelVerifiedTargetOrder,
    setCancelVerifiedTargetOrder,
    isCancellingVerified,
    completeRefundTargetOrder,
    setCompleteRefundTargetOrder,
    isCompletingRefund,
    filterStatus,
    setFilterStatus,
    onlyPendingRefundHariH,
    setOnlyPendingRefundHariH,
    searchQuery,
    setSearchQuery,
    showAddManualModal,
    setShowAddManualModal,
    searchSantriText,
    setSearchSantriText,
    selectedSantriKode,
    setSelectedSantriKode,
    manualJumlah,
    setManualJumlah,
    manualMetode,
    setManualMetode,
    manualLangsungVerifikasi,
    setManualLangsungVerifikasi,
    manualKirimWa,
    setManualKirimWa,
    isSubmittingManual,
    fetchData,
    santriMap,
    paguTerjual,
    paguDikunci,
    kursiMenungguVerifikasi,
    kursiMenungguPembayaran,
    sisaPagu,
    countMenungguVerifikasi,
    countMenungguPembayaran,
    countDiverifikasi,
    countBatal,
    countMenungguRefundHariH,
    totalNominalRefundHariH,
    filteredOrders,
    filteredSantriList,
    selectedSantri,
    handleVerifikasiOrder,
    handleTolakOrder,
    handleSubmitTambahManual,
    handleDownloadBuktiOrder,
    handleUpdateBuktiOrder,
    handleUpdatePaguGlobal,
    handleCancelVerifiedOrder,
    handleCompleteRefundOrder,
  } = useVerifikasiData();

  return (
    <AuthGuard allowedRoles={['ADMIN']}>
      <div className="w-full px-4 sm:px-5 lg:px-6 pt-5 pb-12 space-y-5">
        <VerifikasiHeaderAndStats
          setShowAddManualModal={setShowAddManualModal}
          onOpenPaguModal={() => setShowPaguModal(true)}
          paguTotal={paguTotal}
          paguTerjual={paguTerjual}
          paguDikunci={paguDikunci}
          sisaPagu={sisaPagu}
          countMenungguVerifikasi={countMenungguVerifikasi}
          kursiMenungguVerifikasi={kursiMenungguVerifikasi}
          countMenungguPembayaran={countMenungguPembayaran}
          kursiMenungguPembayaran={kursiMenungguPembayaran}
          countMenungguRefundHariH={countMenungguRefundHariH}
          totalNominalRefundHariH={totalNominalRefundHariH}
          onQuickOpenRefundHariH={() => {
            setFilterStatus('BATAL');
            setOnlyPendingRefundHariH(true);
          }}
          errorMessage={errorMessage}
          fetchData={() => fetchData(false)}
          statusMsg={statusMsg}
          setStatusMsg={setStatusMsg}
        />

        <VerifikasiOrdersTable
          filterStatus={filterStatus}
          setFilterStatus={setFilterStatus}
          onlyPendingRefundHariH={onlyPendingRefundHariH}
          setOnlyPendingRefundHariH={setOnlyPendingRefundHariH}
          countMenungguRefundHariH={countMenungguRefundHariH}
          totalNominalRefundHariH={totalNominalRefundHariH}
          pembelianListLength={pembelianList.length}
          countMenungguVerifikasi={countMenungguVerifikasi}
          countMenungguPembayaran={countMenungguPembayaran}
          countDiverifikasi={countDiverifikasi}
          countBatal={countBatal}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          loadingData={loadingData}
          filteredOrders={filteredOrders}
          santriMap={santriMap}
          setPreviewBuktiModal={setPreviewBuktiModal}
          isProcessing={isProcessing}
          handleVerifikasiOrder={handleVerifikasiOrder}
          onOpenRejectModal={(order) => setRejectTargetOrder(order)}
          onOpenCancelVerifiedModal={(order) => setCancelVerifiedTargetOrder(order)}
          onOpenCompleteRefundModal={(order) => setCompleteRefundTargetOrder(order)}
        />

        <VerifikasiModals
          previewBuktiModal={previewBuktiModal}
          setPreviewBuktiModal={setPreviewBuktiModal}
          isUpdatingProof={isUpdatingProof}
          isDownloadingProof={isDownloadingProof}
          handleDownloadBuktiOrder={handleDownloadBuktiOrder}
          handleUpdateBuktiOrder={handleUpdateBuktiOrder}
          showPaguModal={showPaguModal}
          setShowPaguModal={setShowPaguModal}
          paguTotal={paguTotal}
          paguTerjual={paguTerjual}
          paguDikunci={paguDikunci}
          isSavingPagu={isSavingPagu}
          handleUpdatePaguGlobal={handleUpdatePaguGlobal}
          rejectTargetOrder={rejectTargetOrder}
          setRejectTargetOrder={setRejectTargetOrder}
          isProcessing={isProcessing}
          handleTolakOrder={handleTolakOrder}
          cancelVerifiedTargetOrder={cancelVerifiedTargetOrder}
          setCancelVerifiedTargetOrder={setCancelVerifiedTargetOrder}
          isCancellingVerified={isCancellingVerified}
          handleCancelVerifiedOrder={handleCancelVerifiedOrder}
          completeRefundTargetOrder={completeRefundTargetOrder}
          setCompleteRefundTargetOrder={setCompleteRefundTargetOrder}
          isCompletingRefund={isCompletingRefund}
          handleCompleteRefundOrder={handleCompleteRefundOrder}
          showAddManualModal={showAddManualModal}
          setShowAddManualModal={setShowAddManualModal}
          handleSubmitTambahManual={handleSubmitTambahManual}
          searchSantriText={searchSantriText}
          setSearchSantriText={setSearchSantriText}
          selectedSantriKode={selectedSantriKode}
          setSelectedSantriKode={setSelectedSantriKode}
          filteredSantriList={filteredSantriList}
          selectedSantri={selectedSantri}
          manualJumlah={manualJumlah}
          setManualJumlah={setManualJumlah}
          manualMetode={manualMetode}
          setManualMetode={setManualMetode}
          manualLangsungVerifikasi={manualLangsungVerifikasi}
          setManualLangsungVerifikasi={setManualLangsungVerifikasi}
          manualKirimWa={manualKirimWa}
          setManualKirimWa={setManualKirimWa}
          isSubmittingManual={isSubmittingManual}
        />
      </div>
    </AuthGuard>
  );
}
