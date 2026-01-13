sap.ui.define([
    'sap/ui/base/Object',
    "zwf1/ues1/model/formatter",
	"sap/ui/model/json/JSONModel",
	"zwf1/ues1/controller/SelectSimpleODataDialog",
	"zwf1/ues1/controller/SelectTableODataDialog"
], function (BaseObject, formatter, JSONModel, SelectSimpleODataDialog, SelectTableODataDialog) {
    "use strict";
    return BaseObject.extend("zwf1.ues1.controller.EditPolozkyZalohyDialog", {
        formatter: formatter,

		_getDialog : function () {
			// create dialog lazily
			if (!this._oDialog) {
                // create dialog via fragment factory
                this._sPrefix = Date.now().toString(16); //create unique hex prefix
                this._oDialog = sap.ui.xmlfragment(this.oView.createId(this._sPrefix), "zwf1.ues1.view.EditPolozkyZalohyDialog", this);
			}
			return this._oDialog;
		},        

		open : async function (_oView, _oCallerController, oOrigData) {            
            this.oView = _oView;
            this.oCallerController = _oCallerController;                    
            this._dialogPromise = new $.Deferred();

			//var oViewModel = this.getModel("masterView");

            var oDialog = this._getDialog();
            
			// connect dialog to view (models, lifecycle)
            this.oView.addDependent(oDialog);           

            this.oViewCtx = this.oView.getBindingContext("Data");     
            
            let oDataModel = this.oView.getModel("Data");
            let oData;          

            if (oOrigData) {
                oData = {
                    data: {
                        // DATUM: {
                        //     value: oOrigData.DATUM.value ? new Date(oOrigData.DATUM.value.getTime()) : null,
                        //     type: "sap.ui.model.type.Date"
                        // },
                        HKONT: oOrigData.HKONT,
                        WRBTR: oOrigData.WRBTR,
                        WAERS: oOrigData.WAERS,
                        KOSTL: oOrigData.KOSTL,
                        PRCTR: oOrigData.PRCTR,
                        PSPNR: oOrigData.PSPNR,
                        AUFNR: oOrigData.AUFNR,
                        GSBER: oOrigData.GSBER,
                        SGTXT: oOrigData.SGTXT,
                        procento: null
                        // TEXT_DOKLADU: oOrigData.TEXT_DOKLADU,
                        // WRBTR: oOrigData.WRBTR,
                        // WAERS: oOrigData.WAERS
                    },
                    _mode: "edit",
                    maxDate: new Date()
                }  
            } else {
                let oUESType = oDataModel.getProperty("/UESTypes").find(t=>t.TypZadosti === oDataModel.getProperty(this.oViewCtx.getPath()+"/FormData/TYP_ZADOSTI"));
                oData = {
                    data: {
                        // DATUM: {
                        //     value: null,
                        //     type: "sap.ui.model.type.Date"
                        // },
                        HKONT: null, //oUESType.HkontS,
                        WRBTR: null,
                        WAERS: null,
                        KOSTL: null,
                        PRCTR: null,
                        PSPNR: null,
                        AUFNR: null,
                        GSBER: null,
                        SGTXT: null,
                        procento: null
                        // TEXT_DOKLADU:null,
                        // WRBTR: 0,
                        // WAERS: oViewCtx.getModel().getProperty( oViewCtx.getPath()+"/FormData/WAERS")
                    },
                    _mode: "create",
                    maxDate: new Date()
                }
            }
            let oModel = new JSONModel(oData);
            if (oData.data.WRBTR) {
                oData.data.procento = (100 / this.getView().getModel("Data").getProperty(this.oViewCtx.getPath() + "/FormData/WRBTR")) * oData.data.WRBTR;
            }
            this.oView.setModel(oModel, "polozkaZalohyEdit");

            this.oView.setModel(oModel, "polozkaZalohyEdit");
            oModel.setProperty("/data/WAERS", this.getView().getModel("Data").getProperty(this.oViewCtx.getPath() + "/FormData/WAERS"))
            
            try {
                oDialog.open();
            } catch (oError) {
                this._dialogPromise.reject(oError);
            }
            
            return this._dialogPromise;        
        },
        
		onCloseDialog : function () {
			var oDialog = this._getDialog();
            oDialog.close();
			this.oView.removeDependent(oDialog);               
            this._dialogPromise.reject();
		},        

        getView : function() {
            return this.oView;
        },

        getCallerController : function() {
            return this.oCallerController;
        },

        getOwnerComponent : function() {
            return this.oCallerController.getOwnerComponent();
        },
		
        byId: function(sId) {
            return this.getView().byId( this._sPrefix + "--" +sId);
        },

		onInputValueLiveChange: function(oEvent) {
            var oInput = oEvent.getSource();
            var oEditModel = this.getView().getModel("polozkaZalohyEdit");
            var nTotalWRBTR = this.getView().getModel("Data").getProperty(this.oViewCtx.getPath() + "/FormData/WRBTR");  
            var sId = oInput.getId();
            /*
            if (sId.indexOf("idInputWRBTRFragment") !== -1) {
                var nCurr = oInput.getValue();
                var nPercent = (100/nTotalWRBTR) * nCurr;
                oEditModel.setProperty("/data/procento", nPercent);
            } else {
                var nCurrPerc = oInput.getValue();
                var nWRBTR = (nTotalWRBTR/100) * nCurrPerc;
                oEditModel.setProperty("/data/WRBTR", nWRBTR);
            }
            */
		},

		onInputValueHelpRequest: function(oEvent) {
			var oSource = oEvent.getSource();
			var oModel = this.getView().getModel("polozkaZalohyEdit");
            const rb = this.getView().getModel("i18n").getResourceBundle();
            
            if (oSource.getId().indexOf("idInputWaers") !== -1) {
				if (!this._selectDialog) {
					this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Měna"), "WAERS");
				} 
			} else if (oSource.getId().indexOf("idInputKOSTL") !== -1) {
                if (!this._selectDialog) {
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Nákl_středisko"), "KOSTL");
                }
			} else if (oSource.getId().indexOf("idInputPRCTR") !== -1) {
                if (!this._selectDialog) {
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Profitcentrum"), "PRCTR");
                }                
            } else if (oSource.getId().indexOf("idInputPSPNR") !== -1) {
                if (!this._selectDialog) {
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Prvek"), "PSPNR");
                }
            } else if (oSource.getId().indexOf("idInputAUFNR") !== -1) {
                if (!this._selectDialog) {
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Zdroj"), "AUFNR");
                }
            } else if (oSource.getId().indexOf("idInputGSBER") !== -1) {
                if (!this._selectDialog) {
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Pracovní_úsek"), "GSBER");
                }
            }

			this._selectDialog
				.setMultiSelect(false)
				.select()
				.done(oSelection => {  
					if (oSource.getId().indexOf("idInputWaers") !== -1) {
						oModel.setProperty( "/data/WAERS", oSelection.Value);
					} else if (oSource.getId().indexOf("idInputKOSTL") !== -1) {
                        oModel.setProperty("/data/KOSTL", oSelection.Value);
                        oModel.setProperty("/data/GSBER", oSelection.Param1);
                        oModel.setProperty("/data/PRCTR", oSelection.Param2);
					} else if (oSource.getId().indexOf("idInputPRCTR") !== -1) {
                        oModel.setProperty("/data/PRCTR", oSelection.Value);                        
                    } else if (oSource.getId().indexOf("idInputPSPNR") !== -1) {
                        oModel.setProperty("/data/PSPNR", oSelection.Title);
                    } else if (oSource.getId().indexOf("idInputAUFNR") !== -1) {
                        oModel.setProperty("/data/AUFNR", oSelection.Value);
                    } else if (oSource.getId().indexOf("idInputGSBER") !== -1) {
                        oModel.setProperty("/data/GSBER", oSelection.Value);
                    }
				 })
				.always(() => {
					this._selectDialog.destroy();
					delete this._selectDialog;                    
				});             	
		},

		onInputValueChanged: function(oEvent) {
		},

		onInputValueSubmit: function(oEvent) {

		},

        onAcceptDialog: function(oEvent) {
            let oModel = this.getView().getModel("polozkaZalohyEdit");
            let oData = oModel.getData();
            
			var oDialog = this._getDialog();
            oDialog.close();
			this.oView.removeDependent(oDialog);     

            this._dialogPromise.resolve(oData.data);
        }

    })
});
