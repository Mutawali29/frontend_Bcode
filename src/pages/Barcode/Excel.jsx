import React, { useState, useRef, useEffect } from "react";
import Barcode from "react-barcode";
import html2canvas from "html2canvas";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { useUser } from "../../context/UserContext";
import * as XLSX from "xlsx";
import { IoIosWifi } from "react-icons/io";
import { IoIosBatteryFull } from "react-icons/io";
import { HiBars3 } from "react-icons/hi2";
import { IoRadioButtonOn } from "react-icons/io5";
import { IoIosArrowBack } from "react-icons/io";
import domToImage from "dom-to-image";

// Localization data remains unchanged
const localization = {
    // Your existing localization object
    English: {
        language: "Language",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Choose Identifier",
        generateAuto: "Generate Auto",
        submit: "SUBMIT",
        generateNewBarcode: "GENERATE NEW BARCODE",
        coinsNotEnough: "COINS NOT ENOUGH",
        downloadBarcode: "Download Barcode",
        theme: "Theme",
        dark: "Dark",
        light: "Light",
        deviceInfo: "Device Info",
        cancel: "Cancel",
        ok: "OK",
        identifierNote: "Note: When you select EID or SN as the identifier, values will be automatically generated for each record. You only need to provide IMEI (and optionally IMEI2) in your Excel file.",
        file: "Excel file",
        aturan: "Must use a template file available at the following link!",
        downloadexcel: "Download Excel Template",
        downloadAllZip: "Download All Barcodes (ZIP)",
        generating: "Generating...",
        clearAll: "Clear All Barcodes",
        areYouSure: "Are you sure you want to clear all barcodes?",
        batch: "Batch"
    },
    // Include all other language entries from your original code
    Indonesia: {
        language: "Bahasa",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Pilih Identifier",
        generateAuto: "Generate Otomatis",
        submit: "KIRIM",
        generateNewBarcode: "GENERATE BARCODE BARU",
        coinsNotEnough: "KOIN TIDAK CUKUP",
        downloadBarcode: "Unduh Barcode",
        theme: "Tema",
        dark: "Gelap",
        light: "Terang",
        deviceInfo: "Info Perangkat",
        cancel: "Batal",
        ok: "OK",
        identifierNote: "Catatan: Ketika Anda memilih EID atau SN sebagai pengenal, nilai akan dibuat secara otomatis untuk setiap catatan. Anda hanya perlu menyediakan IMEI (dan IMEI2 secara opsional) dalam file Excel Anda.",
        file: "File Excel",
        aturan: "Wajib menggunakan file template sesuai dengan yang tersedia di tautan berikut!",
        downloadexcel: "Download Template Excel",
        downloadAllZip: "Unduh Semua Barcode (ZIP)",
        generating: "Menghasilkan...",
        clearAll: "Hapus Semua Barcode",
        areYouSure: "Apakah Anda yakin ingin menghapus semua barcode?",
        batch: "Batch"
    },
    // Add the new keys to other languages as well...
    Thailand: {
        language: "ภาษา",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "เลือกตัวระบุ",
        generateAuto: "สร้างอัตโนมัติ",
        submit: "ส่ง",
        generateNewBarcode: "สร้างบาร์โค้ดใหม่",
        coinsNotEnough: "เหรียญไม่เพียงพอ",
        downloadBarcode: "ดาวน์โหลดบาร์โค้ด",
        theme: "ธีม",
        dark: "มืด",
        light: "สว่าง",
        deviceInfo: "ข้อมูลอุปกรณ์",
        cancel: "ยกเลิก",
        ok: "ตกลง",
        identifierNote: "หมายเหตุ: เมื่อคุณเลือก EID หรือ SN เป็นตัวระบุ ค่าจะถูกสร้างขึ้นโดยอัตโนมัติสำหรับแต่ละระเบียน คุณเพียงแค่ต้องระบุ IMEI (และ IMEI2 เป็นตัวเลือก) ในไฟล์ Excel ของคุณ",
        file: "ไฟล์ Excel",
        aturan: "ต้องใช้ไฟล์เทมเพลตที่มีอยู่ในลิงก์ต่อไปนี้!",
        downloadexcel: "ดาวน์โหลดเทมเพลต Excel",
        downloadAllZip: "ดาวน์โหลดบาร์โค้ดทั้งหมด (ZIP)",
        generating: "กำลังสร้าง...",
        clearAll: "ลบบาร์โค้ดทั้งหมด",
        areYouSure: "คุณแน่ใจหรือไม่ว่าต้องการลบบาร์โค้ดทั้งหมด?",
        batch: "ชุด"
    },
    Malaysia: {
        language: "Bahasa",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Pilih Pengecam",
        generateAuto: "Jana Automatik",
        submit: "HANTAR",
        generateNewBarcode: "JANA BARCODE BARU",
        coinsNotEnough: "SYILING TAK MENCUKUPI",
        downloadBarcode: "Muat Turun Barcode",
        theme: "Tema",
        dark: "Gelap",
        light: "Cerah",
        deviceInfo: "Maklumat Peranti",
        cancel: "Batal",
        ok: "OK",
        identifierNote: "Nota: Apabila anda memilih EID atau SN sebagai pengenal, nilai akan dijana secara automatik untuk setiap rekod. Anda hanya perlu menyediakan IMEI (dan IMEI2 secara pilihan) dalam fail Excel anda.",
        file: "Fail Excel",
        aturan: "Wajib menggunakan fail templat yang tersedia di pautan berikut!",
        downloadexcel: "Muat Turun Templat Excel",
        downloadAllZip: "Muat Turun Semua Barcode (ZIP)",
        generating: "Menjana...",
        clearAll: "Padam Semua Barcode",
        areYouSure: "Adakah anda pasti ingin memadamkan semua barcode?",
        batch: "Kelompok"
    },
    Korea: {
        language: "언어",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "식별자 선택",
        generateAuto: "자동 생성",
        submit: "제출",
        generateNewBarcode: "새 바코드 생성",
        coinsNotEnough: "코인 부족",
        downloadBarcode: "바코드 다운로드",
        theme: "테마",
        dark: "어두운 모드",
        light: "밝은 모드",
        deviceInfo: "장치 정보",
        cancel: "취소",
        ok: "확인",
        identifierNote: "참고: EID 또는 SN을 식별자로 선택하면 각 레코드에 대한 값이 자동으로 생성됩니다. Excel 파일에 IMEI(및 선택적으로 IMEI2)만 제공하면 됩니다.",
        file: "엑셀 파일",
        aturan: "다음 링크에서 제공되는 템플릿 파일을 사용해야 합니다!",
        downloadexcel: "엑셀 템플릿 다운로드",
        downloadAllZip: "모든 바코드 다운로드 (ZIP)",
        generating: "생성 중...",
        clearAll: "모든 바코드 지우기",
        areYouSure: "모든 바코드를 지우시겠습니까?",
        batch: "배치"
    },
    China: {
        language: "语言",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "选择标识符",
        generateAuto: "自动生成",
        submit: "提交",
        generateNewBarcode: "生成新条形码",
        coinsNotEnough: "硬币不足",
        downloadBarcode: "下载条形码",
        theme: "主题",
        dark: "深色",
        light: "浅色",
        deviceInfo: "设备信息",
        cancel: "取消",
        ok: "确定",
        identifierNote: "注意：当您选择 EID 或 SN 作为标识符时，系统将为每条记录自动生成值。您只需在 Excel 文件中提供 IMEI（以及可选的 IMEI2）。",
        file: "Excel文件",
        aturan: "必须使用以下链接提供的模板文件！",
        downloadexcel: "下载Excel模板",
        downloadAllZip: "下载所有条形码 (ZIP)",
        generating: "正在生成...",
        clearAll: "清除所有条形码",
        areYouSure: "确定要清除所有条形码吗？",
        batch: "批次"
    },
    Vietnam: {
        language: "Ngôn ngữ",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Chọn định danh",
        generateAuto: "Tạo tự động",
        submit: "GỬI",
        generateNewBarcode: "TẠO MÃ VẠCH MỚI",
        coinsNotEnough: "KHÔNG ĐỦ TIỀN XU",
        downloadBarcode: "Tải xuống mã vạch",
        theme: "Chủ đề",
        dark: "Tối",
        light: "Sáng",
        deviceInfo: "Thông tin thiết bị",
        cancel: "Hủy",
        ok: "Đồng ý",
        identifierNote: "Lưu ý: Khi bạn chọn EID hoặc SN làm định danh, các giá trị sẽ được tạo tự động cho mỗi bản ghi. Bạn chỉ cần cung cấp IMEI (và tùy chọn IMEI2) trong tệp Excel của mình.",
        file: "Tập tin Excel",
        aturan: "Bắt buộc sử dụng file mẫu có sẵn tại liên kết sau!",
        downloadexcel: "Tải xuống Mẫu Excel",
        downloadAllZip: "Tải xuống tất cả mã vạch (ZIP)",
        generating: "Đang tạo...",
        clearAll: "Xóa tất cả mã vạch",
        areYouSure: "Bạn có chắc muốn xóa tất cả mã vạch không?",
        batch: "Lô"
    },
    Spain: {
        language: "Idioma",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Elegir identificador",
        generateAuto: "Generar automáticamente",
        submit: "ENVIAR",
        generateNewBarcode: "GENERAR NUEVO CÓDIGO DE BARRAS",
        coinsNotEnough: "MONEDAS INSUFICIENTES",
        downloadBarcode: "Descargar código de barras",
        theme: "Tema",
        dark: "Oscuro",
        light: "Claro",
        deviceInfo: "Información del dispositivo",
        cancel: "Cancelar",
        ok: "Aceptar",
        identifierNote: "Nota: Cuando seleccione EID o SN como identificador, los valores se generarán automáticamente para cada registro. Solo necesita proporcionar IMEI (y opcionalmente IMEI2) en su archivo Excel.",
        file: "Archivo Excel",
        aturan: "¡Debe usar un archivo de plantilla disponible en el siguiente enlace!",
        downloadexcel: "Descargar plantilla de Excel",
        downloadAllZip: "Descargar todos los códigos de barras (ZIP)",
        generating: "Generando...",
        clearAll: "Borrar todos los códigos de barras",
        areYouSure: "¿Está seguro de que desea borrar todos los códigos de barras?",
        batch: "Lote"
    },
    France: {
        language: "Langue",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Choisir l'identifiant",
        generateAuto: "Générer automatiquement",
        submit: "ENVOYER",
        generateNewBarcode: "GÉNÉRER UN NOUVEAU CODE-BARRES",
        coinsNotEnough: "PIÈCES INSUFFISANTES",
        downloadBarcode: "Télécharger le code-barres",
        theme: "Thème",
        dark: "Sombre",
        light: "Clair",
        deviceInfo: "Informations de l'appareil",
        cancel: "Annuler",
        ok: "OK",
        identifierNote: "Remarque : Lorsque vous sélectionnez EID ou SN comme identifiant, les valeurs seront générées automatiquement pour chaque enregistrement. Vous n'avez qu'à fournir l'IMEI (et éventuellement l'IMEI2) dans votre fichier Excel.",
        file: "Fichier Excel",
        aturan: "Vous devez utiliser un fichier modèle disponible à l'adresse suivante !",
        downloadexcel: "Télécharger le modèle Excel",
        downloadAllZip: "Télécharger tous les codes-barres (ZIP)",
        generating: "Génération en cours...",
        clearAll: "Effacer tous les codes-barres",
        areYouSure: "Êtes-vous sûr de vouloir effacer tous les codes-barres ?",
        batch: "Lot"
    },
    Norway: {
        language: "Språk",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Velg identifikator",
        generateAuto: "Generer automatisk",
        submit: "SEND",
        generateNewBarcode: "GENERER NY STREKKODE",
        coinsNotEnough: "IKKE NOK MYNTER",
        downloadBarcode: "Last ned strekkode",
        theme: "Tema",
        dark: "Mørk",
        light: "Lys",
        deviceInfo: "Enhetsinformasjon",
        cancel: "Avbryt",
        ok: "OK",
        identifierNote: "Merk: Når du velger EID eller SN som identifikator, vil verdier bli automatisk generert for hver post. Du trenger bare å oppgi IMEI (og valgfritt IMEI2) i Excel-filen din.",
        file: "Excel-fil",
        aturan: "Du må bruke en mal-fil som er tilgjengelig på følgende lenke!",
        downloadexcel: "Last ned Excel-mal",
        downloadAllZip: "Last ned alle strekkoder (ZIP)",
        generating: "Genererer...",
        clearAll: "Fjern alle strekkoder",
        areYouSure: "Er du sikker på at du vil fjerne alle strekkoder?",
        batch: "Parti"
    }
};

const Excel = () => {
    const { coins, useCoin, fetchCoins } = useUser();
    const languages = ["English", "Indonesia", "Thailand", "Malaysia", "Korea", "China", "Vietnam", "Spain", "France", "Norway"];
    const [language, setLanguage] = useState("English");
    const [file, setFile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [allBarcodeData, setAllBarcodeData] = useState([]); // Track all batches of generated barcodes
    const [currentBarcodeData, setCurrentBarcodeData] = useState([]); // Current batch to be added
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState("");
    const [darkMode, setDarkMode] = useState(false);
    const [identifierType, setIdentifierType] = useState("IMEI"); 
    const barcodeContainerRef = useRef(null);

    // Add this function to generate random time
const generateRandomTime = () => {
    const randomHour = Math.floor(Math.random() * 12) + 1;
    const randomMinute = Math.floor(Math.random() * 60);
    return `${randomHour.toString().padStart(2, '0')}:${randomMinute.toString().padStart(2, '0')}`;
};

    // Format time to HH:MM
    const formatTime = (date) => {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    };

    // Generate random SN
    const generateRandomSN = () => {
        const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        let randomSN = "";
        for (let i = 0; i < 12; i++) {
            randomSN += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        return randomSN;
    };

    // Generate random EID
    const generateRandomEID = () => {
        return "890490320050088826000" + Math.random().toString().slice(2, 14);
    };

    // Generate template Excel data structure
    const generateTemplateData = () => {
        const headers = [
            ["IMEI", "IMEI2", "EID", "SN", ""]
        ];
        const emptyRows = Array(30).fill(Array(5).fill(""));
        return [...headers, ...emptyRows];
    };

    // Download Excel template 
    const downloadExcelTemplate = () => {
        setIsLoading(true);
        
        import("xlsx").then(XLSX => {
            try {
                const wb = XLSX.utils.book_new();
                const templateData = generateTemplateData();
                const ws = XLSX.utils.aoa_to_sheet(templateData);
                
                // Set column widths
                const columnWidths = [
                    { wch: 20 }, // IMEI
                    { wch: 20 }, // IMEI2
                    { wch: 20 }, // EID
                    { wch: 20 }, // SN
                    { wch: 15 }  // Extra column
                ];
                
                ws['!cols'] = columnWidths;
                XLSX.utils.book_append_sheet(wb, ws, "TemplateBarcode");
                XLSX.writeFile(wb, "barcode_template.xlsx");
            } catch (error) {
                console.error("Failed to generate Excel template:", error);
                alert("Failed to download template. Please try again.");
            } finally {
                setIsLoading(false);
            }
        }).catch(error => {
            console.error("Failed to load XLSX library:", error);
            alert("Failed to load required library. Please check your internet connection and try again.");
            setIsLoading(false);
        });
    };

    const handleFileChange = (event) => {
        setFile(event.target.files[0]);
    };

    // Process Excel file and extract data
    const parseExcelFile = (fileObject) => {
        return new Promise((resolve, reject) => {
            import("xlsx").then(XLSX => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const data = e.target.result;
                        const workbook = XLSX.read(data, { type: 'array' });
                        const firstSheetName = workbook.SheetNames[0];
                        const worksheet = workbook.Sheets[firstSheetName];
                        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                        
                        // Extract header row and data rows
                        const headers = jsonData[0];
                        const dataRows = jsonData.slice(1).filter(row => row.length > 0 && row[0]); // Filter out empty rows
                        
                        // Map rows to objects with column names
                        // Inside parseExcelFile function, when creating records
                        const records = dataRows.map(row => {
                            const record = {};
                            headers.forEach((header, index) => {
                                if (header) {
                                    record[header] = row[index] || "";
                                }
                            });
                            
                            // Add MEID calculation (first 14 digits of IMEI)
                            if (record.IMEI && record.IMEI.toString().length >= 14) {
                                record.MEID = record.IMEI.toString().substring(0, 14);
                            }
                            
                            // Always generate the values based on identifierType, overriding any existing values
                            if (identifierType === "EID") {
                                record.EID = generateRandomEID();
                                record.SN = ""; // Clear SN field to avoid conflicts
                            }
                            
                            if (identifierType === "SN") {
                                record.SN = generateRandomSN();
                                record.EID = ""; // Clear EID field to avoid conflicts
                            }
                            
                            // Add unique static time for each barcode
                            record.staticTime = generateRandomTime();
                            
                            // Add batch timestamp and ID for tracking
                            record.batchId = Date.now();
                            record.generatedAt = new Date().toISOString();
                            
                            return record;
                        });
                        
                        resolve(records);
                    } catch (error) {
                        reject(error);
                    }
                };
                reader.onerror = (error) => reject(error);
                reader.readAsArrayBuffer(fileObject);
            }).catch(error => {
                reject(error);
            });
        });
    };

    // Handle form submission
    const handleSubmit = async (event) => {
        event.preventDefault();
        
        // Reset error state
        setError("");
        
        if (!file) {
            alert("Please select a file to upload");
            return;
        }
        
        setIsLoading(true);
        
        try {
            const records = await parseExcelFile(file);
            
            // Validate required IMEI field
            const validRecords = records.filter(record => record.IMEI && record.IMEI.toString().length === 15);
            
            if (validRecords.length === 0) {
                alert("No valid IMEI numbers found in the file. IMEI must be 15 digits.");
                setIsLoading(false);
                return;
            }

            // Check if both EID and SN are present in the same record
            // const recordsWithBothIdentifiers = validRecords.filter(
            //     record => record.EID && record.EID.toString().trim() !== "" && 
            //              record.SN && record.SN.toString().trim() !== ""
            // );

            // if (recordsWithBothIdentifiers.length > 0) {
            //     alert("Error: Some records contain both EID and SN values. Please choose one identifier type and make sure the other is empty in your Excel file.");
            //     setIsLoading(false);
            //     return;
            // }
            
            // Check if user has enough coins for all valid records
            if (coins < validRecords.length) {
                setError(`Koin tidak cukup! Anda membutuhkan ${validRecords.length} koin untuk menghasilkan ${validRecords.length} barcode.`);
                setIsLoading(false);
                return;
            }
            
            // Use coins for each valid record
            for (let i = 0; i < validRecords.length; i++) {
                const result = await useCoin();
                if (!result.success) {
                    setError(`Gagal menggunakan koin pada barcode ke-${i+1}! ${result.message || ""}`);
                    setIsLoading(false);
                    return;
                }
            }
            
            // Refresh coins after successful use
            fetchCoins();
            
            // Generate unique batch ID
            const batchId = Date.now();
            const barcodeWithBatchId = validRecords.map(record => ({
                ...record,
                batchId
            }));
            
            // Add the new records to the existing records
            setAllBarcodeData(prevData => [...barcodeWithBatchId, ...prevData]);
            setCurrentBarcodeData(validRecords);
            
            // Scroll to the newly generated barcodes after they render
            setTimeout(() => {
                if (barcodeContainerRef.current) {
                    barcodeContainerRef.current.scrollIntoView({ behavior: 'smooth' });
                }
            }, 500);
            
            setIsLoading(false);
            
            // Reset file input
            setFile(null);
            document.querySelector('input[type="file"]').value = "";
        } catch (error) {
            console.error("Error processing Excel file:", error);
            alert("Error processing Excel file. Please check the file format and try again.");
            setIsLoading(false);
        }
    };

    // Toggle dark mode
    const toggleDarkMode = () => {
        setDarkMode(!darkMode);
    };

    // Download single barcode
    // Download single barcode with higher resolution
    // Download single barcode with higher resolution
const downloadBarcode = (index, batchId) => {
    // Find the element in allBarcodeData that has this index and batchId
    const dataIndex = allBarcodeData.findIndex(item => 
        item.batchId === batchId && allBarcodeData.filter(d => d.batchId === batchId).indexOf(item) === index
    );
    
    if (dataIndex === -1) return;
    
    // Create a unique element ID based on batch and index
    const elementId = `barcode-${batchId}-${index}`;
    const element = document.getElementById(elementId);
    
    if (!element) return;
    
    // Show loading indicator
    const loadingIndicator = document.createElement('div');
    loadingIndicator.className = 'fixed top-0 left-0 w-full h-full flex items-center justify-center bg-black bg-opacity-50 z-50';
    loadingIndicator.innerHTML = '<div class="bg-white p-4 rounded-lg">Generating HD barcode...</div>';
    document.body.appendChild(loadingIndicator);
    
    // Create a high-resolution container
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.width = `${element.offsetWidth * 3}px`; // 3x the original size
    container.style.height = `${element.offsetHeight * 3}px`;
    container.style.overflow = 'hidden';
    
    // Clone the element to avoid modifying the original
    const clone = element.cloneNode(true);
    // Apply scaling transform to increase resolution
    clone.style.transform = 'scale(3)';
    clone.style.transformOrigin = 'top left';
    clone.style.width = '100%';
    clone.style.margin = '0';
    clone.style.padding = '0';
    container.appendChild(clone);
    document.body.appendChild(container);
    
    // Use domToImage with specific options for high quality
    domToImage.toPng(clone, {
        quality: 1.0,
        width: element.offsetWidth * 3,
        height: element.offsetHeight * 3,
        style: {
            'transform': 'scale(3)',
            'transform-origin': 'top left',
            'margin': '0',
            'padding': '0'
        },
        bgcolor: darkMode ? '#000000' : '#ffffff'
    })
    .then((dataUrl) => {
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = `barcode_HD_${allBarcodeData[dataIndex].IMEI || 'unknown'}_${darkMode ? 'dark' : 'light'}.png`;
        link.click();
        
        // Clean up
        document.body.removeChild(container);
        document.body.removeChild(loadingIndicator);
    })
    .catch((error) => {
        console.error("Error downloading HD barcode:", error);
        
        // Fallback to html2canvas with higher scale factor
        html2canvas(element, {
            width: element.offsetWidth,
            height: element.offsetHeight,
            scale: 4, // Higher resolution (was 2)
            backgroundColor: darkMode ? '#000000' : '#ffffff',
            logging: false,
            allowTaint: true,
            useCORS: true
        }).then(canvas => {
            const link = document.createElement("a");
            link.href = canvas.toDataURL('image/png', 1.0); // Highest quality
            link.download = `barcode_HD_${allBarcodeData[dataIndex].IMEI || 'unknown'}_${darkMode ? 'dark' : 'light'}.png`;
            link.click();
            document.body.removeChild(container);
            document.body.removeChild(loadingIndicator);
        }).catch(err => {
            console.error("Fallback to html2canvas also failed:", err);
            alert("Failed to generate HD barcode. Please try again.");
            document.body.removeChild(container);
            document.body.removeChild(loadingIndicator);
        });
    });
};

    // Download barcodes by batch
    const downloadBatchBarcodes = async (batchId) => {
        const batchBarcodes = allBarcodeData.filter(item => item.batchId === batchId);
        
        if (batchBarcodes.length === 0) return;
        
        setGenerating(true);
        
        try {
            const zip = new JSZip();
            const barcodeFolder = zip.folder(`barcodes_batch_${batchId}`);
            const promises = [];
            
            for (let i = 0; i < batchBarcodes.length; i++) {
                const elementId = `barcode-${batchId}-${i}`;
                const element = document.getElementById(elementId);
                if (!element) continue;
                
                const promise = html2canvas(element).then((canvas) => {
                    return new Promise((resolve) => {
                        canvas.toBlob((blob) => {
                            barcodeFolder.file(`barcode_${batchBarcodes[i].IMEI || `unknown_${i}`}_${darkMode ? 'dark' : 'light'}.png`, blob);
                            resolve();
                        });
                    });
                });
                
                promises.push(promise);
            }
            
            await Promise.all(promises);
            
            const zipBlob = await zip.generateAsync({ type: "blob" });
            saveAs(zipBlob, `barcodes_batch_${batchId}_${darkMode ? 'dark' : 'light'}.zip`);
        } catch (error) {
            console.error("Error generating ZIP file:", error);
            alert("Error creating barcode ZIP file. Please try again.");
        } finally {
            setGenerating(false);
        }
    };

   // Download all barcodes as a ZIP
// Download all barcodes as a high-resolution ZIP
const downloadAllBarcodes = async () => {
    if (!barcodeContainerRef.current || allBarcodeData.length === 0) return;
    
    setGenerating(true);
    
    // Show loading indicator
    const loadingIndicator = document.createElement('div');
    loadingIndicator.className = 'fixed top-0 left-0 w-full h-full flex items-center justify-center bg-black bg-opacity-50 z-50';
    loadingIndicator.innerHTML = `<div class="bg-white p-6 rounded-lg">
        <p class="text-lg font-semibold mb-2">Generating HD Barcodes</p>
        <p class="text-gray-600 mb-3">Processing ${allBarcodeData.length} barcodes in high resolution...</p>
        <div class="w-full bg-gray-200 rounded-full h-2.5">
            <div class="bg-blue-600 h-2.5 rounded-full" style="width: 0%" id="progress-bar"></div>
        </div>
        <p class="mt-2 text-sm text-gray-500" id="progress-text">0/${allBarcodeData.length}</p>
    </div>`;
    document.body.appendChild(loadingIndicator);
    
    const zip = new JSZip();
    const promises = [];
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    let completed = 0;

    // Function to update progress
    const updateProgress = () => {
        completed++;
        const percentage = Math.round((completed / allBarcodeData.length) * 100);
        if (progressBar) progressBar.style.width = `${percentage}%`;
        if (progressText) progressText.innerText = `${completed}/${allBarcodeData.length}`;
    };

    // Process each barcode
    for (let i = 0; i < allBarcodeData.length; i++) {
        const batchId = allBarcodeData[i].batchId;
        const batchIndex = allBarcodeData.filter(item => item.batchId === batchId).indexOf(allBarcodeData[i]);
        const elementId = `barcode-${batchId}-${batchIndex}`;
        const element = document.getElementById(elementId);

        if (element) {
            const promise = new Promise((resolve, reject) => {
                // Create a temporary container with 3x scaling for higher resolution
                const container = document.createElement('div');
                container.style.position = 'absolute';
                container.style.left = '-9999px';
                container.style.width = `${element.offsetWidth * 3}px`;
                container.style.height = `${element.offsetHeight * 3}px`;
                container.style.overflow = 'hidden';
                
                // Clone the element to avoid modifying the original
                const clone = element.cloneNode(true);
                // Apply scaling transform
                clone.style.transform = 'scale(3)';
                clone.style.transformOrigin = 'top left';
                clone.style.width = '100%';
                clone.style.margin = '0';
                clone.style.padding = '0';
                container.appendChild(clone);
                document.body.appendChild(container);
                
                // Use domToImage with high quality settings
                domToImage.toPng(clone, {
                    quality: 1.0,
                    width: element.offsetWidth * 3,
                    height: element.offsetHeight * 3,
                    bgcolor: darkMode ? '#000000' : '#ffffff',
                    cacheBust: true,
                    style: {
                        'transform': 'scale(3)',
                        'transform-origin': 'top left',
                        'margin': '0',
                        'padding': '0'
                    }
                })
                .then((dataUrl) => {
                    const base64Data = dataUrl.split(",")[1];
                    const barcode = allBarcodeData[i];
                    zip.file(`barcode_HD_${i}_${barcode.IMEI}_${darkMode ? 'dark' : 'light'}.png`, base64Data, { base64: true });
                    
                    // Clean up
                    document.body.removeChild(container);
                    updateProgress();
                    resolve();
                })
                .catch(error => {
                    console.error(`Error capturing barcode ${i}:`, error);
                    
                    // Fallback to html2canvas with higher scale
                    html2canvas(element, {
                        scale: 4, // Higher resolution
                        backgroundColor: darkMode ? '#000000' : '#ffffff',
                        logging: false,
                        allowTaint: true,
                        useCORS: true
                    }).then(canvas => {
                        canvas.toBlob((blob) => {
                            const barcode = allBarcodeData[i];
                            zip.file(`barcode_HD_${i}_${barcode.IMEI}_${darkMode ? 'dark' : 'light'}.png`, blob);
                            document.body.removeChild(container);
                            updateProgress();
                            resolve();
                        }, 'image/png', 1.0); // Highest quality
                    }).catch(err => {
                        console.error(`Fallback also failed for barcode ${i}:`, err);
                        document.body.removeChild(container);
                        updateProgress();
                        resolve(); // Still resolve to allow other barcodes to be processed
                    });
                });
            });
            
            promises.push(promise);
        }
    }

    try {
        await Promise.all(promises);
        const content = await zip.generateAsync({ 
            type: "blob",
            compression: "DEFLATE",
            compressionOptions: {
                level: 6 // Balanced compression (0-9)
            }
        });
        saveAs(content, `all_barcodes_HD_${darkMode ? 'dark' : 'light'}.zip`);
    } catch (error) {
        console.error("Error creating ZIP file:", error);
        alert("Failed to download HD barcodes. Please try again.");
    } finally {
        document.body.removeChild(loadingIndicator);
        setGenerating(false);
    }
};

    // Clear all generated barcodes
    const clearAllBarcodes = () => {
        if (confirm("Are you sure you want to clear all generated barcodes?")) {
            setAllBarcodeData([]);
        }
    };
    
    // Clear a specific batch
    const clearBatchBarcodes = (batchId) => {
        if (confirm("Are you sure you want to clear this batch of barcodes?")) {
            setAllBarcodeData(prevData => prevData.filter(item => item.batchId !== batchId));
        }
    };

    // Group barcodes by batch
    const groupedBarcodes = React.useMemo(() => {
        const groups = {};
        allBarcodeData.forEach(item => {
            if (!groups[item.batchId]) {
                groups[item.batchId] = [];
            }
            groups[item.batchId].push(item);
        });
        
        // Sort by batchId (newest first)
        return Object.entries(groups).sort((a, b) => b[0] - a[0]);
    }, [allBarcodeData]);

    // Phone Frame Display Component with Android support
    const PhoneFrameDisplay = ({ data, index, batchId }) => {
        // Check if we should show Android frame (when identifier type is SN)
        const showAndroidFrame = identifierType === "SN" || (data.SN && !data.EID);

        const isDarkMode = darkMode;
        
        // Generate a unique ID for each barcode element
        const elementId = `barcode-${batchId}-${index}`;
        
        // Android frame display
        if (showAndroidFrame) {
            const frameStyle = darkMode 
                ? "bg-black" 
                : "bg-gray-100";
            
            const textStyle = darkMode
                ? "text-white"
                : "text-black";
                
            return (
                <div id={elementId} className="max-w-md mx-auto">
                    {/* Android phone frame */}
                    <div className={`${frameStyle} rounded-sm overflow-hidden border-6 p-6 ${darkMode ? 'border-black' : 'border-gray-300'} relative shadow-xl`}>
                        
                        {/* Device Info content */}
                        <div className={`${darkMode ? 'bg-zinc-800' : 'bg-gray-200'} mt-40 ${textStyle} px-4 pb-4 pt-4 flex flex-col rounded-xl`}>
                            <h1 className="text-xl font-bold">IMEI(MEID) and S/N</h1>
                            
                            <div className="mb-2 flex flex-col">
                                <p className="text-md mb-1">IMEI1</p>
                                <p className="text-md mb-0">{data.IMEI} / 01</p>
                                <div className={`${darkMode ? 'bg-black' : 'bg-gray-300'} pt-0 pb-0 flex justify-center mb-0 w-full`}>
                                    <div className="bg-white px-14 w-full h-[65px] flex items-center overflow-hidden">
                                        <Barcode value={data.IMEI.toString()} format="CODE128" width={1.8} height={67} displayValue={false} />
                                    </div>
                                </div>
                            </div>
                            
                            {data.IMEI2 && data.IMEI2.toString().length > 0 && (
                                <div className="mb-0 flex flex-col">
                                    <p className="text-md mb-1">IMEI2</p>
                                    <p className="text-md mb-0">{data.IMEI2} / 01</p>
                                    <div className={`${darkMode ? 'bg-black' : 'bg-gray-300'} pt-0 pb-0 flex justify-center mb-4 w-full`}>
                                        <div className="bg-white px-14 w-full h-[65px] flex items-center overflow-hidden">
                                            <Barcode value={data.IMEI2.toString()} format="CODE128" width={2.1} height={67} displayValue={false} />
                                        </div>
                                    </div>
                                </div>
                            )}
                            
                            {data.SN && (
                                <div className="mb-0 flex flex-col">
                                    <p className="text-md mb-1">SN</p>
                                    <p className="text-md mb-3">{data.SN}</p>
                                    <div className={`${darkMode ? 'bg-black' : 'bg-gray-300'} pt-0 pb-0 flex justify-center mb-4 w-full`}>
                                        <div className="bg-white px-16 w-full h-[65px] flex items-center overflow-hidden">
                                            <Barcode value={data.SN} format="CODE128" width={5.5} height={295} displayValue={false} />
                                        </div>
                                    </div>
                                </div>
                            )}
                            
                            {/* OK button */}
                            <div className="mt-0 mb-5 text-center">
                                <p className="text-lg font-bold">OK</p>
                            </div>
                        </div>
                        {/* Android navigation bar */}
                        <div className={`flex justify-center space-x-24 mt-8 text-2xl ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                            <HiBars3 />
                            <IoRadioButtonOn />
                            <IoIosArrowBack />
                        </div>
                    </div>
                </div>
            );
        }
        
        // Original iOS style display (for IMEI and EID)
        // Dynamic styling based on dark/light mode
        const frameStyle = darkMode 
            ? "bg-black" 
            : "bg-white border-gray-200";
        
        const contentBgStyle = darkMode 
            ? "bg-zinc-900" 
            : "bg-white";
        
        const textStyle = darkMode
            ? "text-white"
            : "text-gray-900";
        
        const barcodeBgStyle = darkMode 
            ? "bg-gray-200" 
            : "bg-white";
            
        const statusBarStyle = darkMode
            ? "bg-black"
            : "bg-zinc-50";
            
        const cancelButtonStyle = darkMode
            ? "text-blue-500"
            : "text-blue-600";
            
        const homeIndicatorStyle = darkMode
            ? "bg-gray-400"
            : "bg-gray-300";
        
        return (
            <div id={elementId} className="max-w-[352px] mx-auto">
                {/* Phone frame */}
                <div className={`rounded-none overflow-hidden border-5 relative shadow-xl ${frameStyle}`}>
                    {/* Status bar */}
                    <div className={`${statusBarStyle} ${textStyle} py-1 px-4 flex justify-between items-center text-xs`}>
                        <div className="text-base font-semibold">{data.staticTime}</div>
                        <div className="flex items-center space-x-1">
                            <span className="mt-1 text-lg text-gray-500">•••• </span>
                            <IoIosWifi className="text-xl"/>
                            <IoIosBatteryFull className="text-3xl"/>
                        </div>
                    </div>

                    <div className={`${isDarkMode ? 'bg-black' : 'bg-zinc-50'}`}>
                        <div className={`${isDarkMode ? 'bg-neutral-900' : 'bg-stone-300'} text-white text-center flex justify-center items-center ml-5 h-[8px] rounded-t-xl w-[90%]`}>
                            <p className="hidden">HELLO</p>
                        </div>
                    </div>
                    
                    {/* Cancel button */}
                    <div className={`${isDarkMode ? 'bg-black' : 'bg-zinc-50'}`}>
                        <div className={`${isDarkMode ? 'bg-zinc-900 text-blue-500 border-zinc-800' : 'bg-white text-blue-600 border-white'} p-4 rounded-t-2xl text-left text-base shadow-sm  border-t-[0.05px] shadow-md`}>
                            {localization[language].cancel}
                        </div>
                    </div>
                    
                    {/* Device Info content */}
                    <div className={`${contentBgStyle} ${textStyle} mt-[-2px] px-4 pb-12 pt-4 flex flex-col items-center`}>
                        <h1 className="text-3xl font-bold mb-12 text-center">{localization[language].deviceInfo}</h1>
                        
                        {/* Show EID only if identifierType is EID or it's available */}
                        {(identifierType === "EID" || (data.EID && !data.SN)) && data.EID && (
                            <div className="mb-8 flex flex-col items-center">
                                <div className="flex text-center space-x-1 px-2">
                                    <p className="text-base mb-3">EID</p>
                                    <p className="text-base mb-3">{data.EID}</p>
                                </div>
                                <Barcode
                                    className="mt-4" 
                                    value={data.EID} 
                                    format="CODE128" 
                                    width={1.1} 
                                    height={40} 
                                    displayValue={false} 
                                />
                            </div>
                        )}
                        
                        <div className="mb-8 flex flex-col items-center">
                            <p className="text-base mb-3">IMEI1 {data.IMEI}</p>
                            <Barcode className="mt-3" value={data.IMEI.toString()} format="CODE128" width={1.2} height={40} displayValue={false} />
                        </div>
                        
                        {data.IMEI2 && data.IMEI2.toString().length > 0 && (
                            <div className="mb-8 flex flex-col items-center">
                                <p className="text-base mb-3">IMEI2 {data.IMEI2}</p>
                                <Barcode className="mt-3" value={data.IMEI2.toString()} format="CODE128" width={1.4} height={40} displayValue={false} />
                            </div>
                        )}
                        
                        {/* Ensure MEID exists before rendering it */}
                        {data.MEID && (
                            <div className="mb-8 flex flex-col items-center">
                                <p className="text-base mb-3">MEID {data.MEID}</p>
                                <Barcode className="mt-3" value={data.MEID.toString()} format="CODE128" width={1.2} height={40} displayValue={false} />
                            </div>
                        )}
                        
                        {/* Show SN for iOS frame when applicable */}
                        {(identifierType === "SN" || (data.SN && !data.EID)) && data.SN && (
                            <div className="mb-8 flex flex-col items-center">
                                <p className="text-lg mb-3">SN {data.SN}</p>
                                <div className={`${barcodeBgStyle} p-2 flex justify-center mb-6 border border-gray-200`}>
                                    <Barcode 
                                        value={data.SN} 
                                        format="CODE128" 
                                        width={1.2} 
                                        height={50} 
                                        displayValue={false} 
                                    />
                                </div>
                            </div>
                        )}
                        
                        {/* Home indicator */}
                        <div className="flex justify-center mt-12">
                            <div className={`w-32 h-1 ${homeIndicatorStyle} rounded-full mt-4`}></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // Format date for display
    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleString();
    };

    return (
        <div className="ml-[-50px] sm:ml-0 mr-[-210px] sm:mr-0 p-6">
            
            <div className="bg-white p-6 rounded shadow-md">
                <h2 className="text-xl font-semibold">Generate Barcode (Excel)</h2>
                
                {/* Display error message if any */}
                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mt-4">
                        {error}
                    </div>
                )}
                
                <p className="text-green-600 font-medium my-2">
                    {localization[language].aturan}
                </p>
                <button 
                    onClick={downloadExcelTemplate} 
                    disabled={isLoading}
                    className="px-4 py-2 bg-green-600 text-white rounded"
                >
                     {isLoading ? "Processing..." : localization[language].downloadexcel}
                </button>
                <form onSubmit={handleSubmit} className="mt-4 text-xl">
                    <label className="block">{localization[language].language} <span className="text-red-600">*</span></label>
                    <select 
                        value={language} 
                        onChange={(e) => setLanguage(e.target.value)} 
                        className="w-full border rounded p-2"
                    >
                        {languages.map((lang) => (
                            <option key={lang} value={lang}>{lang}</option>
                        ))}
                    </select>

                    {/* New select for identifier type */}
                    <label className="block mt-4"> {localization[language].chooseIdentifier} <span className="text-red-600">*</span></label>
                    <select 
                        value={identifierType} 
                        onChange={(e) => setIdentifierType(e.target.value)} 
                        className="w-full border rounded p-2"
                    >
                        <option value="IMEI">IMEI Only</option>
                        <option value="EID">EID</option>
                        <option value="SN">SN</option>
                    </select>
                    
                    <div className="mt-2 text-sm text-gray-600">
                        <p>{localization[language].identifierNote}</p>
                    </div>
                    
                    <label className="block mt-4">{localization[language].file} <span className="text-red-600">*</span></label>
                    <input 
                        type="file" 
                        accept=".xlsx, .xls" 
                        onChange={handleFileChange} 
                        className="w-full border rounded p-2"
                    />
                    <button 
                        type="submit" 
                        disabled={isLoading || coins <= 0}
                        type="submit" 
                        disabled={isLoading || coins <= 0}
                        className="px-4 py-2 bg-blue-600 text-white rounded mt-4"
                    >
                        {isLoading ? localization[language].processing : localization[language].generate} submit
                    </button>
                    
                    <div className="mt-2 text-sm text-gray-600">
                        <p>{localization[language].coinNote} {coins} {localization[language].coins}</p>
                    </div>
                </form>
                
                {/* Toggle Dark Mode */}
                <div className="mt-4">
                    <label className="inline-flex items-center cursor-pointer">
                        <input 
                            type="checkbox" 
                            checked={darkMode} 
                            onChange={toggleDarkMode} 
                            className="sr-only peer"
                        />
                        <div className="relative w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                        <span className="ml-3 text-sm font-medium">{darkMode ? localization[language].darkMode : localization[language].lightMode}</span> TOGGLE MODE
                    </label>
                </div>
                
                {/* Generated Barcodes */}
                {allBarcodeData.length > 0 && (
                    <div ref={barcodeContainerRef} className="mt-8">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-semibold">{localization[language].generatedBarcodes}</h3>
                            <div className="flex space-x-2">
                                <button 
                                    onClick={downloadAllBarcodes} 
                                    disabled={generating}
                                    className="px-3 py-1 bg-green-600 text-white rounded text-sm"
                                >
                                    {generating ? localization[language].generating : localization[language].downloadAll}
                                    Download as ZIP
                                </button>
                                <button 
                                    onClick={clearAllBarcodes}
                                    className="px-3 py-1 bg-red-600 text-white rounded text-sm"
                                >
                                    {localization[language].clearAll} 
                                </button>
                            </div>
                        </div>
                        
                        {/* Display barcodes grouped by batch */}
                        {groupedBarcodes.map(([batchId, batchItems]) => (
                            <div key={batchId} className="mb-8 pb-6 border-b">
                                <div className="flex justify-between items-center mb-4">
                                    <h4 className="font-medium">
                                        {localization[language].batch} {new Date(parseInt(batchId)).toLocaleString()} 
                                        ({batchItems.length} {localization[language].items})
                                    </h4>
                                    <div className="flex space-x-2">
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {batchItems.map((item, index) => (
                                        <div key={`${batchId}-${index}`} className="border p-2 rounded shadow-sm">
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="font-medium">
                                                    {localization[language].imei}: {item.IMEI}
                                                </span>
                                                <button 
                                                    onClick={() => downloadBarcode(index, parseInt(batchId))}
                                                    className="px-2 py-1 bg-indigo-600 text-white rounded text-xs"
                                                >
                                                    {localization[language].download} Download Individually
                                                </button>
                                            </div>
                                            <PhoneFrameDisplay 
                                                data={item} 
                                                index={index} 
                                                batchId={parseInt(batchId)} 
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Excel;