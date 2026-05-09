'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Edit, 
  Download, 
  Share2, 
  Trash2,
  FileText,
  User,
  Stethoscope,
  Calendar,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import ProtectedRoute from '../../protected-route';
import SidebarLayout from '../../components/sidebar-layout';

const reportTypeLabels: Record<string, string> = {
  lab: 'Laboratuvar',
  laboratory: 'Laboratuvar',
  imaging: 'Görüntüleme',
  diagnostic: 'Tanı',
  treatment: 'Tedavi',
  'follow-up': 'Kontrol',
  vaccination: 'Aşı',
  surgery: 'Ameliyat',
  dental: 'Diş',
};

const reportStatusLabels: Record<string, string> = {
  pending: 'Beklemede',
  'in-progress': 'Devam ediyor',
  'in progress': 'Devam ediyor',
  completed: 'Tamamlandı',
  reviewed: 'İncelendi',
};

const priorityLabels: Record<string, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
  urgent: 'Acil',
  normal: 'Normal',
};

function normalizeValue(value?: string) {
  return value?.trim().toLowerCase() || '';
}

function getReportTypeLabel(type?: string) {
  const normalized = normalizeValue(type);
  return reportTypeLabels[normalized] || type || 'Tıbbi Rapor';
}

function getReportStatusLabel(status?: string) {
  const normalized = normalizeValue(status);
  return reportStatusLabels[normalized] || status || 'Bilinmiyor';
}

function getPriorityLabel(priority?: string) {
  const normalized = normalizeValue(priority);
  return priorityLabels[normalized] || priority || 'Normal';
}

function formatDate(date?: string) {
  return date ? new Date(date).toLocaleDateString('tr-TR') : 'Yok';
}

export default function ReportDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const response = await fetch(`/api/reports/${params.id}`);
        if (response.ok) {
          const data = await response.json();
          setReport(data);
        } else {
          setError('Rapor bulunamadı');
        }
      } catch (error) {
        console.error('Error fetching report:', error);
        setError('Rapor verileri alınamadı');
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchReport();
    }
  }, [params.id]);

  const handleDownloadReport = async () => {
    if (!report) return;
    
    try {
      // Import jsPDF dynamically to avoid SSR issues
      const { default: jsPDF } = await import('jspdf');
      
      // Create new PDF document
      const doc = new jsPDF();
      
      // Set document properties
      doc.setProperties({
        title: `Tıbbi Rapor - ${getReportTypeLabel(report.reportType)}`,
        subject: `${report.petName || 'Hayvan'} için tıbbi rapor`,
        author: report.vetName || 'Tıbbi Personel',
        creator: 'PatiNova Vet Klinik Sistemi'
      });
      
      // Add header
      doc.setFontSize(20);
      doc.setTextColor(44, 62, 80);
      doc.text('TIBBI RAPOR', 105, 20, { align: 'center' });
      
      // Add line separator
      doc.setDrawColor(52, 152, 219);
      doc.setLineWidth(0.5);
      doc.line(20, 30, 190, 30);
      
      // Add report information
      doc.setFontSize(12);
      doc.setTextColor(52, 73, 94);
      
      let yPosition = 50;
      
      // Report Type and Date
      doc.setFontSize(14);
      doc.setTextColor(41, 128, 185);
      doc.text('Rapor Bilgileri', 20, yPosition);
      yPosition += 10;
      
      doc.setFontSize(10);
      doc.setTextColor(52, 73, 94);
      doc.text(`Rapor Turu: ${getReportTypeLabel(report.reportType)}`, 20, yPosition);
      yPosition += 7;
      doc.text(`Rapor Tarihi: ${formatDate(report.reportDate)}`, 20, yPosition);
      yPosition += 7;
      doc.text(`Durum: ${getReportStatusLabel(report.status)}`, 20, yPosition);
      yPosition += 7;
      doc.text(`Oncelik: ${getPriorityLabel(report.priority)}`, 20, yPosition);
      yPosition += 15;
      
      // Patient Information
      doc.setFontSize(14);
      doc.setTextColor(41, 128, 185);
      doc.text('Hayvan Bilgileri', 20, yPosition);
      yPosition += 10;
      
      doc.setFontSize(10);
      doc.setTextColor(52, 73, 94);
      doc.text(`Hayvan Adi: ${report.petName || 'Yok'}`, 20, yPosition);
      yPosition += 7;
      doc.text(`Hayvan No: ${report.petId || 'Yok'}`, 20, yPosition);
      yPosition += 15;
      
      // Doctor Information
      doc.setFontSize(14);
      doc.setTextColor(41, 128, 185);
      doc.text('Doktor Bilgileri', 20, yPosition);
      yPosition += 10;
      
      doc.setFontSize(10);
      doc.setTextColor(52, 73, 94);
      doc.text(`Veteriner: ${report.vetName || 'Yok'}`, 20, yPosition);
      yPosition += 7;
      doc.text(`Doktor No: ${report.doctorId || 'Yok'}`, 20, yPosition);
      yPosition += 15;
      
      // Medical Information
      doc.setFontSize(14);
      doc.setTextColor(41, 128, 185);
      doc.text('Tibbi Bilgiler', 20, yPosition);
      yPosition += 10;
      
      // Findings
      doc.setFontSize(12);
      doc.setTextColor(52, 73, 94);
      doc.text('Bulgular:', 20, yPosition);
      yPosition += 7;
      
      doc.setFontSize(10);
      const findings = report.findings || 'Kayitli bulgu yok';
      const findingsLines = doc.splitTextToSize(findings, 170);
      doc.text(findingsLines, 20, yPosition);
      yPosition += (findingsLines.length * 5) + 10;
      
      // Diagnosis
      if (report.diagnosis) {
        doc.setFontSize(12);
        doc.setTextColor(52, 73, 94);
        doc.text('Teshis:', 20, yPosition);
        yPosition += 7;
        
        doc.setFontSize(10);
        const diagnosisLines = doc.splitTextToSize(report.diagnosis, 170);
        doc.text(diagnosisLines, 20, yPosition);
        yPosition += (diagnosisLines.length * 5) + 10;
      }
      
      // Recommendations
      if (report.recommendations) {
        doc.setFontSize(12);
        doc.setTextColor(52, 73, 94);
        doc.text('Oneriler:', 20, yPosition);
        yPosition += 7;
        
        doc.setFontSize(10);
        const recommendationsLines = doc.splitTextToSize(report.recommendations, 170);
        doc.text(recommendationsLines, 20, yPosition);
        yPosition += (recommendationsLines.length * 5) + 10;
      }
      
      // Notes
      if (report.notes) {
        doc.setFontSize(12);
        doc.setTextColor(52, 73, 94);
        doc.text('Ek Notlar:', 20, yPosition);
        yPosition += 7;
        
        doc.setFontSize(10);
        const notesLines = doc.splitTextToSize(report.notes, 170);
        doc.text(notesLines, 20, yPosition);
        yPosition += (notesLines.length * 5) + 10;
      }
      
      // Footer
      doc.setFontSize(8);
      doc.setTextColor(149, 165, 166);
      doc.text(`Olusturulma: ${new Date().toLocaleString('tr-TR')}`, 20, 280);
      doc.text('PatiNova Vet Klinik Sistemi', 20, 285);
      
      // Save the PDF
      const fileName = `tibbi_rapor_${report._id}_${report.reportType || 'rapor'}.pdf`;
      doc.save(fileName);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('PDF oluşturulamadı. Lütfen tekrar deneyin.');
    }
  };

  const handleDeleteReport = async () => {
    if (!report) return;
    
    if (confirm(`"${getReportTypeLabel(report.reportType)}" raporunu silmek istediğinizden emin misiniz?`)) {
      try {
        const response = await fetch(`/api/reports/${params.id}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          router.push('/reports');
        } else {
          alert('Rapor silinemedi');
        }
      } catch (error) {
        console.error('Error deleting report:', error);
        alert('Rapor silinirken bir hata oluştu');
      }
    }
  };

  const getStatusColor = (status: string | undefined) => {
    if (!status) return 'bg-gray-100 text-gray-800';
    
    switch (status.toLowerCase()) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'in progress':
      case 'in-progress':
        return 'bg-blue-100 text-blue-800';
      case 'reviewed':
        return 'bg-indigo-100 text-indigo-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string | undefined) => {
    if (!type) return 'bg-gray-100 text-gray-800';
    
    switch (type.toLowerCase()) {
      case 'laboratory':
      case 'lab':
        return 'bg-blue-100 text-blue-800';
      case 'radiology':
      case 'imaging':
        return 'bg-purple-100 text-purple-800';
      case 'cardiology':
        return 'bg-red-100 text-red-800';
      case 'pathology':
      case 'diagnostic':
        return 'bg-orange-100 text-orange-800';
      case 'dental':
        return 'bg-cyan-100 text-cyan-800';
      case 'treatment':
      case 'surgery':
      case 'vaccination':
      case 'follow-up':
        return 'bg-emerald-100 text-emerald-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string | undefined) => {
    if (!priority) return 'bg-gray-100 text-gray-800';
    
    switch (priority.toLowerCase()) {
      case 'urgent':
        return 'bg-red-100 text-red-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'normal':
      case 'medium':
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <SidebarLayout
          title="Rapor Detayları"
          description="Tıbbi raporun detaylı bilgilerini görüntüleyin"
        >
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </SidebarLayout>
      </ProtectedRoute>
    );
  }

  if (error || !report) {
    return (
      <ProtectedRoute>
        <SidebarLayout
          title="Rapor Bulunamadı"
          description="İstenen rapor bulunamadı"
        >
          <div className="text-center py-12">
            <AlertCircle className="mx-auto h-12 w-12 text-red-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Rapor bulunamadı</h3>
            <p className="mt-1 text-sm text-gray-700">
              {error || 'Aradığınız rapor mevcut değil veya kaldırılmış.'}
            </p>
            <div className="mt-6">
              <Link
                href="/reports"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Raporlara Dön
              </Link>
            </div>
          </div>
        </SidebarLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <SidebarLayout
        title="Rapor Detayları"
        description="Tıbbi raporun detaylı bilgilerini görüntüleyin"
      >
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Link
              href="/reports"
              className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mb-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Raporlara Dön
            </Link>
            
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {getReportTypeLabel(report.reportType)}
                </h1>
                <p className="text-sm text-gray-600 mt-1">
                  Rapor No: {report._id}
                </p>
              </div>
              
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleDownloadReport}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <Download className="h-4 w-4 mr-2" />
                  İndir
                </button>
                
                <Link
                  href={`/reports/${report._id}/edit`}
                  className="inline-flex items-center px-3 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Düzenle
                </Link>
              </div>
            </div>
          </div>

          {/* Report Information */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {/* Header Section */}
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <FileText className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      {getReportTypeLabel(report.reportType)}
                    </h2>
                    <div className="flex items-center space-x-4 mt-1">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(report.status)}`}>
                        {getReportStatusLabel(report.status)}
                      </span>
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(report.priority)}`}>
                        {getPriorityLabel(report.priority)} Öncelik
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <p className="text-sm text-gray-600">Rapor Tarihi</p>
                  <p className="text-sm font-medium text-gray-900">
                    {formatDate(report.reportDate)}
                  </p>
                </div>
              </div>
            </div>

            {/* Content Sections */}
            <div className="p-6 space-y-6">
              {/* Patient & Doctor Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center space-x-3 mb-3">
                    <User className="h-5 w-5 text-gray-600" />
                    <h3 className="text-sm font-medium text-gray-900">Hayvan Bilgileri</h3>
                  </div>
                  <p className="text-sm text-gray-900 font-medium">{report.petName || 'Yok'}</p>
                  <p className="text-sm text-gray-600">Hayvan No: {report.petId || 'Yok'}</p>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center space-x-3 mb-3">
                    <Stethoscope className="h-5 w-5 text-gray-600" />
                    <h3 className="text-sm font-medium text-gray-900">Doktor Bilgileri</h3>
                  </div>
                  <p className="text-sm text-gray-900 font-medium">{report.vetName || 'Yok'}</p>
                  <p className="text-sm text-gray-600">{report.department || 'Genel Tıp'}</p>
                </div>
              </div>

              {/* Report Details */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-900 mb-2">Bulgular</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {report.findings || 'Kayıtlı bulgu yok'}
                    </p>
                  </div>
                </div>

                {report.diagnosis && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Teşhis</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">
                        {report.diagnosis}
                      </p>
                    </div>
                  </div>
                )}

                {report.recommendations && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Öneriler</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">
                        {report.recommendations}
                      </p>
                    </div>
                  </div>
                )}

                {report.notes && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Ek Notlar</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">
                        {report.notes}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={handleDownloadReport}
                    className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Raporu İndir
                  </button>
                  
                  <button className="inline-flex items-center text-sm text-gray-600 hover:text-gray-800">
                    <Share2 className="h-4 w-4 mr-2" />
                    Raporu Paylaş
                  </button>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Link
                    href={`/reports/${report._id}/edit`}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Raporu Düzenle
                  </Link>
                  
                  <button
                    onClick={handleDeleteReport}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-red-600 hover:bg-red-700"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Raporu Sil
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarLayout>
    </ProtectedRoute>
  );
}
